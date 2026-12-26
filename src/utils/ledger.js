import { BrowserProvider, Contract, JsonRpcProvider, formatEther, isAddress, parseEther, parseUnits } from "ethers";
import artifact from "./PaymentLedger.json";
import { NETWORKS, SEPOLIA_ID } from "../config";

export const validate = ({ addressTo, amount, keyword, message }, balance = null) => {
  const errors = {};
  if (!isAddress(addressTo.trim())) errors.addressTo = "Enter a valid Ethereum address.";
  try {
    const value = parseEther(amount.trim());
    if (value <= 0n) errors.amount = "Enter an amount above 0.";
    else if (balance !== null && value > parseEther(balance)) errors.amount = "This is more than your balance.";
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

// Wallets often suggest a high tip, which uses up test ETH. A small tip is enough on test networks.
export const lowFees = async (provider) => {
  const { baseFeePerGas } = await provider.getBlock("latest");
  if (baseFeePerGas === null) return {};
  const maxPriorityFeePerGas = parseUnits("0.1", "gwei");
  return { maxPriorityFeePerGas, maxFeePerGas: baseFeePerGas * 2n + maxPriorityFeePerGas };
};

const openContract = async (ethereum) => {
  const provider = new BrowserProvider(ethereum);
  const chainId = Number((await provider.getNetwork()).chainId);
  const network = NETWORKS[chainId];
  if (!network) throw new Error("Please switch your wallet to the Sepolia test network.");
  if ((await provider.getCode(network.contract)) === "0x") {
    throw new Error("The smart contract was not found on this network. Nothing was sent.");
  }
  const signer = await provider.getSigner();
  return { chainId, provider, contract: new Contract(network.contract, artifact.abi, signer) };
};

const failure = (message, details, cause) => Object.assign(new Error(message, { cause }), { explained: true, ...details });

const REFUSALS = {
  NoAmount: "Enter an amount above 0. Nothing was sent.",
  BadReceiver: "This address cannot be used as the receiver. Nothing was sent.",
  TextTooLong: "The message or keyword is too long. Nothing was sent.",
  PaymentFailed: "The receiver cannot accept ETH. Nothing was sent.",
};

// One transaction sends the ETH and saves the record. If one part fails, both are undone.
export const sendPayment = async (ethereum, form, onStep) => {
  const { chainId, provider, contract } = await openContract(ethereum);
  const args = [form.addressTo.trim(), form.message.trim(), form.keyword.trim()];
  const value = parseEther(form.amount.trim());

  // Try it without sending first, to catch problems before the wallet opens.
  try {
    await contract.sendAndRecord.staticCall(...args, { value });
  } catch (cause) {
    const reason = REFUSALS[cause?.revert?.name];
    throw reason ? failure(reason, {}, cause) : cause;
  }

  onStep("Confirm the payment in your wallet.");
  const payment = await contract.sendAndRecord(...args, { value, chainId, ...(await lowFees(provider)) });
  const receipt = { chainId, hash: payment.hash };
  try {
    onStep("Waiting for the network to confirm.");
    await payment.wait();
  } catch (cause) {
    throw failure(
      cause?.code === "CALL_EXCEPTION"
        ? "The payment failed, so no ETH was sent and no record was saved."
        : "The payment was submitted but is not confirmed. Check it before sending again.",
      receipt,
      cause
    );
  }
  return receipt;
};

export const loadBalance = async (ethereum, account) =>
  formatEther(await new BrowserProvider(ethereum).getBalance(account));

export const readableError = (error) => {
  const code = error?.code ?? error?.info?.error?.code;
  if (error?.explained) return error.message;
  if (code === "ACTION_REJECTED" || code === 4001) return "You cancelled the request in your wallet.";
  if (code === "INSUFFICIENT_FUNDS") return "Not enough test ETH in this wallet.";
  if (code === -32002) return "Your wallet already has a request open. Please check it.";
  return error?.shortMessage || error?.message || "Something went wrong. Please try again.";
};
