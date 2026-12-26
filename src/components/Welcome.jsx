import { useEffect, useState } from "react";
import { SiEthereum } from "react-icons/si";
import { useTransactions } from "../context/TransactionContext";
import { shortenAddress } from "../utils/shortenAddress";
import { validate } from "../utils/ledger";
import { readRequest } from "../utils/records";
import { FAUCET_URL } from "../config";
import CopyButton from "./CopyButton";

const EMPTY = { addressTo: "", amount: "", keyword: "", message: "" };

const FIELDS = [
  { name: "addressTo", label: "Send to", placeholder: "0x...", maxLength: 42 },
  { name: "amount", label: "Amount (ETH)", placeholder: "0.001", inputMode: "decimal", maxLength: 24 },
  { name: "keyword", label: "Keyword for the picture", placeholder: "coffee", maxLength: 30 },
  { name: "message", label: "Message", placeholder: "Thanks for the coffee!", maxLength: 120 },
];

const STATUS_STYLE = {
  info: "border-blue-400/40 bg-blue-400/10 text-blue-100",
  success: "border-emerald-400/40 bg-emerald-400/10 text-emerald-100",
  error: "border-red-400/40 bg-red-400/10 text-red-100",
};

const Welcome = () => {
  const {
    account, balance, network, demo, wrongNetwork, busy, status, pending,
    connect, switchNetwork, toggleDemo, send, retry,
  } = useTransactions();
  const [form, setForm] = useState(() => readRequest(window.location.hash) || EMPTY);
  const [requested, setRequested] = useState(() => Boolean(readRequest(window.location.hash)));
  const [errors, setErrors] = useState({});

  // Also fill the form when a request link is opened in a tab that already shows the app.
  useEffect(() => {
    const onHash = () => {
      const request = readRequest(window.location.hash);
      if (!request) return;
      setForm(request);
      setErrors({});
      setRequested(true);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const change = ({ target }) => {
    setForm((old) => ({ ...old, [target.name]: target.value }));
    setErrors((old) => ({ ...old, [target.name]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate(form, balance);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (await send(form)) {
      setForm(EMPTY);
      setRequested(false);
    }
  };

  return (
    <section id="send" className="gradient-bg-welcome scroll-mt-16">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="mb-4 inline-block rounded-full border border-white/20 px-3 py-1 text-sm text-gray-300">
            Test network only, no real money
          </p>
          <h1 className="text-4xl leading-tight font-semibold sm:text-5xl">
            Send test ETH and save the record on the blockchain
          </h1>
          <p className="mt-5 max-w-lg text-gray-300">
            Connect a wallet, send test ETH with a short message, and a smart contract keeps the
            record for everyone to see.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {!account && (
              <button type="button" onClick={connect} className="btn-primary px-6 py-3">
                Connect wallet
              </button>
            )}
            <button type="button" onClick={toggleDemo} disabled={busy} className="btn-outline px-6 py-3">
              {demo ? "Leave the demo" : "Try the demo"}
            </button>
          </div>
          <p className="mt-4 text-sm text-gray-400">
            {demo
              ? "Demo is on. Everything stays in this browser tab."
              : "No wallet? The demo shows every step without a blockchain."}
          </p>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="eth-card mb-5 flex h-40 flex-col justify-between rounded-2xl p-5 text-[#14121f]">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#14121f]">
              <SiEthereum fontSize={20} aria-hidden="true" />
            </span>
            <div>
              <p className="flex items-center gap-2 text-sm font-medium">
                {account ? shortenAddress(account) : "No wallet connected"}
                {account && <CopyButton text={account} label="Copy address" className="underline" />}
              </p>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="text-lg font-semibold">
                  {demo ? "Demo" : wrongNetwork ? "Unsupported network" : network.name}
                </p>
                {account && balance !== null && (
                  <p className="font-semibold">{Number(Number(balance).toFixed(4))} ETH</p>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={submit} noValidate className="panel p-5">
            {requested && (
              <p className="mb-4 rounded-lg border border-amber-300/40 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">
                A payment request link filled in this form. Check the address before you send.
              </p>
            )}
            {FIELDS.map(({ name, label, ...rest }) => (
              <div key={name} className="mb-3">
                <label htmlFor={name} className="mb-1 block text-sm text-gray-300">{label}</label>
                <input
                  id={name}
                  name={name}
                  value={form[name]}
                  onChange={change}
                  disabled={busy}
                  autoComplete="off"
                  aria-invalid={Boolean(errors[name])}
                  aria-describedby={errors[name] ? `${name}-error` : undefined}
                  className="field"
                  {...rest}
                />
                {errors[name] && (
                  <p id={`${name}-error`} className="mt-1 text-sm text-red-300">{errors[name]}</p>
                )}
              </div>
            ))}

            {!account ? (
              <button type="button" onClick={connect} className="btn-primary mt-2 w-full py-3">
                Connect wallet to send
              </button>
            ) : wrongNetwork ? (
              <button type="button" onClick={switchNetwork} className="btn-primary mt-2 w-full py-3">
                Switch to Sepolia
              </button>
            ) : (
              <button type="submit" disabled={busy} className="btn-primary mt-2 w-full py-3">
                {busy ? "Working..." : demo ? "Send in demo" : "Send now"}
              </button>
            )}

            <div aria-live="polite">
              {status && (
                <p className={`mt-4 rounded-lg border px-3 py-2 text-sm ${STATUS_STYLE[status.type]}`}>
                  {status.text}
                  {status.links?.map(({ label, url }) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer" className="mt-1 block underline">
                      {label}
                    </a>
                  ))}
                </p>
              )}
            </div>
            {pending && (
              <button type="button" onClick={retry} disabled={busy} className="btn-outline mt-3 w-full py-3">
                Save the record again
              </button>
            )}
            {!demo && (
              <p className="mt-4 text-sm text-gray-400">
                Need test ETH?{" "}
                <a href={FAUCET_URL} target="_blank" rel="noreferrer" className="text-blue-300 underline-offset-2 hover:underline">
                  Get some free on Sepolia
                </a>
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
};

export default Welcome;
