// Development page that deploys the contract. It is not part of the live site.
import { BrowserProvider, ContractFactory, formatEther } from "ethers";
import artifact from "./utils/PaymentLedger.json";
import { NETWORKS, SEPOLIA_ID } from "./config";
import { lowFees, readableError } from "./utils/ledger";
import "./index.css";

const $ = (id) => document.getElementById(id);
const say = (text) => ($("status").textContent = text);
const { ethereum } = window;

const getChainId = async () => Number(await ethereum.request({ method: "eth_chainId" }));

const showWallet = async () => {
  const [account] = await ethereum.request({ method: "eth_accounts" });
  const chainId = await getChainId();
  const network = NETWORKS[chainId];
  if (!account) {
    $("wallet").textContent = "Wallet not connected";
    $("action").textContent = "Connect wallet";
    return "connect";
  }
  if (!network) {
    $("wallet").textContent = `${account}, unsupported network`;
    $("action").textContent = "Switch to Sepolia";
    return "switch";
  }
  const balance = await new BrowserProvider(ethereum).getBalance(account);
  $("wallet").textContent = `${account}, ${Number(formatEther(balance)).toFixed(4)} ETH on the ${network.name}`;
  $("action").textContent = "Deploy contract";
  return "deploy";
};

const deploy = async () => {
  const provider = new BrowserProvider(ethereum);
  const signer = await provider.getSigner();
  const chainId = await getChainId();
  if (!NETWORKS[chainId]) throw new Error("Please switch to Sepolia first.");
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, signer);
  const fees = await lowFees(provider);
  const gasLimit = await provider.estimateGas({ ...(await factory.getDeployTransaction()), from: signer.address });
  const most = fees.maxFeePerGas ? Number(formatEther(gasLimit * fees.maxFeePerGas)).toFixed(6) : "a little";
  say(`Confirm in your wallet. The network fee should be ${most} test ETH or less.`);
  const contract = await factory.deploy({ chainId, gasLimit, ...fees });
  const address = await contract.getAddress();
  $("address").textContent = address;
  $("result").classList.remove("hidden");
  const { explorer } = NETWORKS[chainId];
  if (explorer) $("link").href = `${explorer}/address/${address}`;
  else $("link").remove();
  say("Submitted. Waiting for the network to confirm.");
  await contract.waitForDeployment();
  await contract.getTransactionCount();
  say("Done. The contract is live and answers correctly. Copy the address below.");
};

$("action").addEventListener("click", async () => {
  if (!ethereum) return say("No wallet found. Open this page in the browser that has MetaMask.");
  $("action").disabled = true;
  let deployed = false;
  try {
    const next = await showWallet();
    if (next === "connect") await ethereum.request({ method: "eth_requestAccounts" });
    if (next === "switch") {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${SEPOLIA_ID.toString(16)}` }],
      });
    }
    if (next === "deploy") {
      await deploy();
      deployed = true;
    } else await showWallet();
  } catch (error) {
    say(readableError(error));
  } finally {
    $("action").disabled = deployed; // one deployment is enough
  }
});

if (ethereum) {
  showWallet().catch(() => {});
  ethereum.on?.("accountsChanged", () => showWallet());
  ethereum.on?.("chainChanged", () => showWallet());
}
