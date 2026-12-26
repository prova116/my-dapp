import { useCallback, useEffect, useState } from "react";
import { TransactionContext } from "./TransactionContext";
import { NETWORKS, SEPOLIA_ID } from "../config";
import { loadPublicRecords, loadWalletRecords, readableError, sendAndRecord } from "../utils/ledger";

const DEMO_ACCOUNT = "0x1111111111111111111111111111111111111111";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const TransactionsProvider = ({ children }) => {
  const { ethereum } = window;
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [demo, setDemo] = useState(false);
  const [records, setRecords] = useState([]);
  const [demoRecords, setDemoRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { type: "info" | "success" | "error", text }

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
        setStatus({ type: "success", text: "Demo finished. Nothing was sent to a blockchain." });
      } else {
        await sendAndRecord(ethereum, form, onStep);
        setStatus({ type: "success", text: "Sent, and the record is saved in the smart contract." });
        await refresh();
      }
      return true;
    } catch (error) {
      console.warn("Transaction not finished:", error);
      setStatus({ type: "error", text: readableError(error) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const value = {
    account: demo ? DEMO_ACCOUNT : account,
    network: NETWORKS[activeChain],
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
  };

  return <TransactionContext.Provider value={value}>{children}</TransactionContext.Provider>;
};
