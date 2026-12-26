import { createContext, useContext } from "react";

export const TransactionContext = createContext(null);
export const useTransactions = () => useContext(TransactionContext);
