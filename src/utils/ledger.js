import { BrowserProvider, Contract, JsonRpcProvider, formatEther, isAddress, parseEther } from "ethers";
import artifact from "./Transactions.json";
import { NETWORKS, SEPOLIA_ID } from "../config";

export const validate = ({ addressTo, amount, keyword, message }) => {
  const errors = {};
  if (!isAddress(addressTo.trim())) errors.addressTo = "Enter a valid Ethereum address.";
  try {
    if (parseEther(amount.trim()) <= 0n) errors.amount = "Enter an amount above 0.";
  } catch {
    errors.amount = "Enter an amount, for example 0.001.";
  }
  if (!keyword.trim()) errors.keyword = "Add a keyword.";
  if (!message.trim()) errors.message = "Add a message.";
  return errors;
};

const toRecord = (tx) => ({
  from: tx[0],
  to: tx[1],
  amount: formatEther(tx[2]),
  message: tx[3],
  time: Number(tx[4]) * 1000,
  keyword: tx[5],
});

const readRecords = async (contract) => (await contract.getAllTransactions()).map(toRecord).reverse();

// Reads the saved records without needing a wallet.
export const loadPublicRecords = async () => {
  const { rpcs, contract } = NETWORKS[SEPOLIA_ID];
  let lastError;
  for (const url of rpcs) {
    const provider = new JsonRpcProvider(url, SEPOLIA_ID, { staticNetwork: true });
    try {
      return await readRecords(new Contract(contract, artifact.abi, provider));
    } catch (error) {
      lastError = error;
    } finally {
      provider.destroy();
    }
  }
  throw lastError;
};

export const loadWalletRecords = (ethereum, chainId) =>
  readRecords(new Contract(NETWORKS[chainId].contract, artifact.abi, new BrowserProvider(ethereum)));

export const sendAndRecord = async (ethereum, form, onStep) => {
  const provider = new BrowserProvider(ethereum);
  const chainId = Number((await provider.getNetwork()).chainId);
  const network = NETWORKS[chainId];
  if (!network) throw new Error("Please switch your wallet to the Sepolia test network.");
  if ((await provider.getCode(network.contract)) === "0x") {
    throw new Error("The smart contract was not found on this network. Nothing was sent.");
  }

  const signer = await provider.getSigner();
  const contract = new Contract(network.contract, artifact.abi, signer);
  const to = form.addressTo.trim();
  const value = parseEther(form.amount.trim());
  const args = [to, value, form.message.trim(), form.keyword.trim()];

  // Make sure the record can be saved before any ETH leaves the wallet.
  await contract.addToBlockchain.staticCall(...args);

  onStep("Step 1 of 2: confirm the payment in your wallet.");
  const payment = await signer.sendTransaction({ to, value, chainId });
  onStep("Step 1 of 2: waiting for the payment to be confirmed.");
  await payment.wait();

  try {
    onStep("Step 2 of 2: confirm saving the record in your wallet.");
    const record = await contract.addToBlockchain(...args, { chainId });
    onStep("Step 2 of 2: saving the record in the smart contract.");
    await record.wait();
  } catch (cause) {
    const error = new Error("The ETH was sent, but the record was not saved.", { cause });
    error.paid = true;
    throw error;
  }
};

export const readableError = (error) => {
  const code = error?.code ?? error?.info?.error?.code;
  if (error?.paid) return error.message;
  if (code === "ACTION_REJECTED" || code === 4001) return "You cancelled the request in your wallet.";
  if (code === "INSUFFICIENT_FUNDS") return "Not enough test ETH in this wallet.";
  if (code === -32002) return "Your wallet already has a request open. Please check it.";
  return error?.shortMessage || error?.message || "Something went wrong. Please try again.";
};
