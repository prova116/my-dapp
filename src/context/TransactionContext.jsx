// src/context/TransactionContext.jsx
import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import { contractABI, contractAddress } from "../utils/constants";

export const TransactionContext = React.createContext();

const { ethereum } = window;

// Write contract
const getEthereumContract = async () => {
  try {
    const provider = new ethers.BrowserProvider(ethereum);
    const signer = await provider.getSigner();
    return new ethers.Contract(contractAddress, contractABI, signer);
  } catch (error) {
    console.error("Error creating contract:", error);
    return null;
  }
};

// Read-only contract
const getEthereumContractReadOnly = async () => {
  try {
    const provider = new ethers.BrowserProvider(ethereum);
    return new ethers.Contract(contractAddress, contractABI, provider);
  } catch (error) {
    console.error("Error creating read-only contract:", error);
    return null;
  }
};

export const TransactionsProvider = ({ children }) => {
  const [formData, setFormData] = useState({ addressTo: "", amount: "", keyword: "", message: "" });
  const [connectedAccount, setConnectedAccount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [transactionsCount, setTransactionCount] = useState(localStorage.getItem("transactionCount"));
  const [transactions, setTransactions] = useState([]);

  const handleChange = (e, name) => {
    setFormData(prev => ({ ...prev, [name]: e.target.value }));
  };

  // ✅ Get all transactions
  const getAllTransactions = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask");

      const transactionsContract = await getEthereumContractReadOnly();
      if (!transactionsContract) return;

      const availableTransactions = await transactionsContract.getAllTransactions();

      console.log("Raw transaction data:", availableTransactions);

      const structuredTransactions = availableTransactions.map((tx) => ({
        addressFrom: tx[0],
        addressTo: tx[1],
        amount: Number(tx[2]) / 1e18,
        message: tx[3],
        timestamp: new Date(Number(tx[4]) * 1000).toLocaleString(),
        keyword: tx[5],
      }));

      console.log("Formatted transactions:", structuredTransactions);
      setTransactions(structuredTransactions); // ✅ FIXED typo
    } catch (error) {
      console.log("Error fetching transactions:", error);
    }
  };

  // ✅ Check wallet
  const checkIfWalletIsConnected = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask.");
      const accounts = await ethereum.request({ method: "eth_accounts" });

      if (accounts.length) {
        setConnectedAccount(accounts[0]);
        console.log("Connected account:", accounts[0]);
        await getAllTransactions();
      } else {
        console.log("No authorized account found");
      }
    } catch (error) {
      console.log("Error checking wallet:", error);
    }
  };

  // ✅ Check transactions count
  const checkIfTransactionsExists = async () => {
    try {
      if (!ethereum) return;
      const transactionsContract = await getEthereumContract();
      if (!transactionsContract) return;

      const currentTransactionCount = await transactionsContract.getTransactionCount();
      localStorage.setItem("transactionCount", currentTransactionCount.toString());
      setTransactionCount(currentTransactionCount.toString());
    } catch (error) {
      console.log("Error checking transactions:", error);
    }
  };

  // ✅ Connect wallet
  const connectWallet = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask.");
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      setConnectedAccount(accounts[0]);
      console.log("Wallet connected:", accounts[0]);
      await getAllTransactions();
    } catch (error) {
      console.log("Error connecting wallet:", error);
    }
  };

  // ✅ Send transaction
  const sendTransaction = async () => {
    try {
      if (!ethereum) return alert("Please install MetaMask.");
      if (!connectedAccount) return alert("Please connect your wallet first.");

      const { addressTo, amount, keyword, message } = formData;
      if (!addressTo || !amount || !keyword || !message) return alert("Please fill all fields.");
      if (!ethers.isAddress(addressTo.trim())) return alert("Invalid recipient address.");

      const contract = await getEthereumContract();
      if (!contract) return;

      const parsedAmount = ethers.parseEther(amount);

      // Send ETH via MetaMask
      await ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: connectedAccount,
            to: addressTo.trim(),
            gas: "0x5208",
            value: ethers.toBeHex(parsedAmount), // ✅ FIXED
          },
        ],
      });

      // Call smart contract
      const tx = await contract.addToBlockchain(addressTo.trim(), parsedAmount, message, keyword);

      setIsLoading(true);
      console.log(`Loading - ${tx.hash}`);
      await tx.wait();
      console.log(`Success - ${tx.hash}`);
      setIsLoading(false);

      const transactionCount = await contract.getTransactionCount();
      setTransactionCount(transactionCount.toString());
      localStorage.setItem("transactionCount", transactionCount.toString());

      await getAllTransactions();
    } catch (error) {
      console.log("Transaction error:", error);
      setIsLoading(false);
      alert(error.message || "Transaction failed");
    }
  };

  useEffect(() => {
    checkIfWalletIsConnected();
    checkIfTransactionsExists();
  
    if (ethereum) {
      ethereum.on("accountsChanged", (accounts) => {
        if (accounts.length) {
          setConnectedAccount(accounts[0]);
          getAllTransactions();
        } else {
          setConnectedAccount(""); // MetaMask disconnected
        }
      });
  
      ethereum.on("chainChanged", (chainId) => {
        window.location.reload(); // Reload to switch networks
      });
    }
  
    return () => {
      if (ethereum) {
        ethereum.removeAllListeners("accountsChanged");
        ethereum.removeAllListeners("chainChanged");
      }
    };
  }, []);
  

  return (
    <TransactionContext.Provider
      value={{
        connectWallet,
        connectedAccount,
        formData,
        setFormData,
        handleChange,
        sendTransaction,
        isLoading,
        transactions,
        transactionsCount,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
};
