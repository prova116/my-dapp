import React, { useContext } from "react";

import { TransactionContext } from "../context/TransactionContext";

import useFetch from "../hooks/useFetch";
import dummyData from "../utils/dummyData";
import { shortenAddress } from "../utils/shortenAddress";

const TransactionsCard = ({ addressTo, addressFrom, timestamp, message, keyword, amount, url }) => {
  const gifUrl = useFetch({ keyword });
  return (
    <div className="flex flex-col items-center justify-between h-full p-2 ">
    <div className="bg-[#181918] m-4 flex flex-col w-72 h-[500px] p-3 rounded-md hover:shadow-2xl">
      {/* From */}
      <div className="bg-[#1a1a1a] border border-gray-700 p-4 rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300 flex-1">
    <a
      href={`https://ropsten.etherscan.io/address/${addressFrom}`}
      target="_blank"
      rel="noreferrer"
      className="text-white no-underline hover:underline"
    >
      <p className="text-white text-sm md:text-base font-medium">From: {shortenAddress(addressFrom)}</p>
    </a>
  </div>

  {/* To */}
  <div className="bg-[#1a1a1a] border border-gray-700 p-4 rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300 flex-1">
    <a
      href={`https://ropsten.etherscan.io/address/${addressTo}`}
      target="_blank"
      rel="noreferrer"
      className="text-white no-underline hover:underline"
    >
      <p className="text-white text-sm md:text-base font-medium">To: {shortenAddress(addressTo)}</p>
    </a>
  </div>
  
      {/* Amount */}
      <div className="bg-[#1a1a1a] border border-gray-700 p-4 rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300">
        <p className="text-white text-sm md:text-base font-medium">Amount: {amount} ETH</p>
      </div>
  
      {/* Message */}
      {message && (
        <div className="bg-[#1a1a1a] border border-gray-700 p-4 rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300">
          <p className="text-white text-sm md:text-base font-medium">Message: {message}</p>
        </div>
      )}
    
  


        {/* Image */}
        <img
  src={gifUrl || url}
  alt="nature"
  className="w-64 h-64 rounded-md shadow-lg object-cover"
/>

        <div className="bg-black p-3 px-5 w-max rounded-3xl -mt-5 shadow-2xl">
          <p className="text-[#ffffff] font-bold">{timestamp}</p>
        </div>
      </div>
    </div>
  );
};

const Transactions = () => {
  const { transactions, currentAccount } = useContext(TransactionContext);

  return (
    <div className="flex w-full justify-center items-center 2xl:px-20 gradient-bg-transactions">
      <div className="flex flex-col md:p-12 py-12 px-4">
        {currentAccount ? (
          <h3 className="text-white text-3xl text-center my-2">
            Latest Transactions
          </h3>
        ) : (
          <h3 className="text-white text-3xl text-center my-2">
            Connect your account to see the latest transactions
          </h3>
        )}

        <div className="flex flex-wrap justify-center items-center mt-10">
          {[...dummyData, ...transactions].reverse().map((transaction, i) => (
            <TransactionsCard key={i} {...transaction} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Transactions;
