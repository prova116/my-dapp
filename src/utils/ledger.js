import { BrowserProvider, Contract, JsonRpcProvider, formatEther, isAddress, parseEther } from "ethers";
import artifact from "./Transactions.json";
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

const openContract = async (ethereum) => {
  const provider = new BrowserProvider(ethereum);
  const chainId = Number((await provider.getNetwork()).chainId);
  const network = NETWORKS[chainId];
  if (!network) throw new Error("Please switch your wallet to the Sepolia test network.");
  if ((await provider.getCode(network.contract)) === "0x") {
    throw new Error("The smart contract was not found on this network. Nothing was sent.");
  }
  const signer = await provider.getSigner();
  return { chainId, signer, contract: new Contract(network.contract, artifact.abi, signer) };
};

const recordArgs = (form) => [
  form.addressTo.trim(),
  parseEther(form.amount.trim()),
  form.message.trim(),
  form.keyword.trim(),
];

// An error that keeps the transaction hash and says whether saving can be tried again.
const failure = (message, details, cause) => Object.assign(new Error(message, { cause }), { explained: true, ...details });

const writeRecord = async ({ contract, chainId }, form, onStep) => {
  let record;
  try {
    onStep("Step 2 of 2: confirm saving the record in your wallet.");
    record = await contract.addToBlockchain(...recordArgs(form), { chainId });
    onStep("Step 2 of 2: saving the record in the smart contract.");
    await record.wait();
    return record.hash;
  } catch (cause) {
    // A record that was submitted may still arrive, so trying again could save it twice.
    if (record && cause?.code !== "CALL_EXCEPTION") {
      throw failure("The ETH was sent, but the record is not confirmed yet. Check it before trying again.", { recordHash: record.hash }, cause);
    }
    throw failure("The ETH was sent, but the record was not saved. You can try saving it again.", { canRetry: true }, cause);
  }
};

export const sendAndRecord = async (ethereum, form, onStep) => {
  const session = await openContract(ethereum);
  const [to, value] = recordArgs(form);

  // Make sure the record can be saved before any ETH leaves the wallet.
  await session.contract.addToBlockchain.staticCall(...recordArgs(form));

  onStep("Step 1 of 2: confirm the payment in your wallet.");
  const payment = await session.signer.sendTransaction({ to, value, chainId: session.chainId });
  const paid = { paymentHash: payment.hash, chainId: session.chainId, from: session.signer.address };
  try {
    onStep("Step 1 of 2: waiting for the payment to be confirmed.");
    await payment.wait();
  } catch (cause) {
    throw failure("The payment was submitted but is not confirmed. Check it before sending again.", paid, cause);
  }

  try {
    return { ...paid, recordHash: await writeRecord(session, form, onStep) };
  } catch (error) {
    throw Object.assign(error, paid);
  }
};

// Saves the record of a payment that already went through.
export const retryRecord = async (ethereum, pending, onStep) => {
  const session = await openContract(ethereum);
  if (session.chainId !== pending.chainId || session.signer.address !== pending.from) {
    throw failure("Use the same account and network that sent the payment.", { canRetry: true });
  }
  return writeRecord(session, pending.form, onStep);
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
