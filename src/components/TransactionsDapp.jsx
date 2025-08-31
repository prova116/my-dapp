import React, { useState, useEffect } from "react";
import transactionsContract from "./contract";
import { ethers } from "ethers";

const TransactionsDapp = () => {
  const [receiver, setReceiver] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [keyword, setKeyword] = useState("");
  const [allTransactions, setAllTransactions] = useState([]);

  // Send transaction
  const sendTransaction = async () => {
    const tx = await transactionsContract.addToBlockchain(
      receiver,
      ethers.utils.parseEther(amount),
      message,
      keyword
    );
    await tx.wait();
    alert("Transaction sent!");
    getTransactions(); // Refresh after sending
  };

  // Get all transactions
  const getTransactions = async () => {
    const transactions = await transactionsContract.getAllTransactions();
    setAllTransactions(transactions);
  };

  useEffect(() => {
    getTransactions();
  }, []);

  return (
    <div>
      <h1>Send ETH Transaction</h1>
      <input placeholder="Receiver" value={receiver} onChange={e => setReceiver(e.target.value)} />
      <input placeholder="Amount (ETH)" value={amount} onChange={e => setAmount(e.target.value)} />
      <input placeholder="Message" value={message} onChange={e => setMessage(e.target.value)} />
      <input placeholder="Keyword" value={keyword} onChange={e => setKeyword(e.target.value)} />
      <button onClick={sendTransaction}>Send Transaction</button>

      <h2>All Transactions</h2>
      <ul>
        {allTransactions.map((tx, i) => (
          <li key={i}>
            {tx.sender} → {tx.receiver}, {ethers.utils.formatEther(tx.amount)} ETH, {tx.message}, Keyword: {tx.keyword}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TransactionsDapp;
