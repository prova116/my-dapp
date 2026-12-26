import { useCallback, useEffect, useState } from "react";
import { formatEther, parseEther } from "ethers";
import { TransactionContext } from "./TransactionContext";
import { NETWORKS, SEPOLIA_ID } from "../config";
import {
  loadBalance,
  loadPublicRecords,
  loadWalletRecords,
  readableError,
  retryRecord,
  sendAndRecord,
} from "../utils/ledger";
import { DEMO_ACCOUNT, DEMO_BALANCE, demoSamples } from "../utils/demo";

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const receiptLinks = ({ chainId, paymentHash, recordHash }) => {
  const explorer = NETWORKS[chainId]?.explorer;
  if (!explorer) return [];
  return [
    paymentHash && { label: "View the payment", url: `${explorer}/tx/${paymentHash}` },
    recordHash && { label: "View the record", url: `${explorer}/tx/${recordHash}` },
  ].filter(Boolean);
};

export const TransactionsProvider = ({ children }) => {
  const { ethereum } = window;
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [demo, setDemo] = useState(false);
  const [records, setRecords] = useState([]);
  const [demoRecords, setDemoRecords] = useState(demoSamples);
  const [demoBalance, setDemoBalance] = useState(DEMO_BALANCE);
  const [balance, setBalance] = useState(null);
  const [pending, setPending] = useState(null); // a payment whose record still has to be saved
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { type: "info" | "success" | "error", text, links }

  const wrongNetwork = Boolean(account) && !demo && chainId !== null && !NETWORKS[chainId];
  const activeChain = account && NETWORKS[chainId] ? chainId : SEPOLIA_ID;

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      setRecords(
        activeChain === SEPOLIA_ID ? await loadPublicRecords() : await loadWalletRecords(ethereum, activeChain)
      );
    } catch (error) {
      console.warn("Could not load records:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [activeChain, ethereum]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const refreshBalance = useCallback(async () => {
    if (!ethereum || !account || !NETWORKS[chainId]) return setBalance(null);
    try {
      setBalance(await loadBalance(ethereum, account));
    } catch (error) {
      console.warn("Could not load the balance:", error);
      setBalance(null);
    }
  }, [ethereum, account, chainId]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  useEffect(() => {
    if (!ethereum) return;
    const onAccounts = (accounts) => setAccount(accounts[0] || "");
    const onChain = (id) => setChainId(Number(id));
    ethereum.request({ method: "eth_accounts" }).then(onAccounts).catch(() => {});
    ethereum.request({ method: "eth_chainId" }).then(onChain).catch(() => {});
    ethereum.on?.("accountsChanged", onAccounts);
    ethereum.on?.("chainChanged", onChain);
    return () => {
      ethereum.removeListener?.("accountsChanged", onAccounts);
      ethereum.removeListener?.("chainChanged", onChain);
    };
  }, [ethereum]);

  const connect = async () => {
    setStatus(null);
    if (!ethereum) {
      setStatus({ type: "error", text: "No wallet found. Install MetaMask, or try the demo." });
      return;
    }
    try {
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      setAccount(accounts[0] || "");
      setChainId(Number(await ethereum.request({ method: "eth_chainId" })));
    } catch (error) {
      setStatus({ type: "error", text: readableError(error) });
    }
  };

  const switchNetwork = async () => {
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${SEPOLIA_ID.toString(16)}` }],
      });
      setChainId(Number(await ethereum.request({ method: "eth_chainId" })));
      setStatus(null);
    } catch (error) {
      setStatus({ type: "error", text: readableError(error) });
    }
  };

  const toggleDemo = () => {
    setDemo((on) => !on);
    setStatus(null);
  };

  // Returns true when everything was sent and saved.
  const send = async (form) => {
    setBusy(true);
    const onStep = (text) => setStatus({ type: "info", text });
    try {
      if (demo) {
        onStep("Demo, step 1 of 2: sending pretend ETH.");
        await pause(1100);
        onStep("Demo, step 2 of 2: saving the record.");
        await pause(1100);
        setDemoRecords((list) => [
          {
            from: DEMO_ACCOUNT,
            to: form.addressTo.trim(),
            amount: form.amount.trim(),
            message: form.message.trim(),
            keyword: form.keyword.trim(),
            time: Date.now(),
          },
          ...list,
        ]);
        setDemoBalance((old) => formatEther(parseEther(old) - parseEther(form.amount.trim())));
        setStatus({ type: "success", text: "Demo finished. Nothing was sent to a blockchain." });
      } else {
        const receipt = await sendAndRecord(ethereum, form, onStep);
        setStatus({
          type: "success",
          text: "Sent, and the record is saved in the smart contract.",
          links: receiptLinks(receipt),
        });
        await Promise.all([refresh(), refreshBalance()]);
      }
      return true;
    } catch (error) {
      console.warn("Transaction not finished:", error);
      setStatus({ type: "error", text: readableError(error), links: receiptLinks(error) });
      if (error.canRetry) {
        setPending({ form, paymentHash: error.paymentHash, chainId: error.chainId, from: error.from });
      }
      if (error.paymentHash) refreshBalance();
      return Boolean(error.paymentHash); // the money left, so clear the form
    } finally {
      setBusy(false);
    }
  };

  const retry = async () => {
    setBusy(true);
    try {
      const recordHash = await retryRecord(ethereum, pending, (text) => setStatus({ type: "info", text }));
      setStatus({
        type: "success",
        text: "The record is saved in the smart contract.",
        links: receiptLinks({ ...pending, recordHash }),
      });
      setPending(null);
      await Promise.all([refresh(), refreshBalance()]);
    } catch (error) {
      console.warn("Record not saved:", error);
      setStatus({ type: "error", text: readableError(error), links: receiptLinks({ ...pending, ...error }) });
      if (error.recordHash) setPending(null);
    } finally {
      setBusy(false);
    }
  };

  const value = {
    account: demo ? DEMO_ACCOUNT : account,
    balance: demo ? demoBalance : balance,
    network: NETWORKS[activeChain],
    pending: demo ? null : pending,
    records: demo ? demoRecords : records,
    loading: !demo && loading,
    loadError: !demo && loadError,
    demo,
    wrongNetwork,
    busy,
    status,
    connect,
    switchNetwork,
    toggleDemo,
    refresh,
    send,
    retry,
  };

  return <TransactionContext.Provider value={value}>{children}</TransactionContext.Provider>;
};
