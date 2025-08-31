import { ethers } from "ethers";
import TransactionsABI from "./contracts/Transactions.json";

if (!window.ethereum) {
  alert("Please install MetaMask!");
}

// Provider + Signer
const provider = new ethers.providers.Web3Provider(window.ethereum);
const signer = provider.getSigner();

// Your deployed contract address
const contractAddress = "0x7B7663E0Dd7a3ad87b9762096c30E74518911CDc";

// Contract instance
const transactionsContract = new ethers.Contract(
  contractAddress,
  TransactionsABI.abi,
  signer
);

export default transactionsContract;
