import { useState } from "react";
import { isAddress } from "ethers";
import { QRCodeSVG } from "qrcode.react";
import { useTransactions } from "../context/TransactionContext";
import { buildRequestUrl } from "../utils/records";
import CopyButton from "./CopyButton";

const RequestPayment = () => {
  const { account, demo } = useTransactions();
  const [typed, setTyped] = useState(null); // null means "use the connected account"
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");

  const to = typed ?? (demo ? "" : account);
  const badAddress = Boolean(to) && !isAddress(to.trim());
  const badAmount = Boolean(amount.trim()) && !/^\d{1,9}(\.\d{1,18})?$/.test(amount.trim());
  const ready = Boolean(to) && !badAddress && !badAmount;
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = ready ? buildRequestUrl(base, { to, amount, message }) : "";

  return (
    <section id="request" className="scroll-mt-16 bg-[#0f0e13]">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold">Request a payment</h2>
          <p className="mt-2 max-w-lg text-gray-300">
            Make a link or QR code. When someone opens it, the form is already filled in for them.
          </p>
          <div className="mt-6 grid max-w-lg gap-3">
            <div>
              <label htmlFor="request-to" className="mb-1 block text-sm text-gray-300">Your address</label>
              <input id="request-to" className="field" placeholder="0x..." maxLength={42} autoComplete="off"
                value={to} onChange={(event) => setTyped(event.target.value)} aria-invalid={badAddress} />
              {badAddress && <p className="mt-1 text-sm text-red-300">Enter a valid Ethereum address.</p>}
            </div>
            <div>
              <label htmlFor="request-amount" className="mb-1 block text-sm text-gray-300">Amount (ETH), optional</label>
              <input id="request-amount" className="field" placeholder="0.001" inputMode="decimal" maxLength={24}
                autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} aria-invalid={badAmount} />
              {badAmount && <p className="mt-1 text-sm text-red-300">Enter a number, for example 0.001.</p>}
            </div>
            <div>
              <label htmlFor="request-message" className="mb-1 block text-sm text-gray-300">Message, optional</label>
              <input id="request-message" className="field" placeholder="Lunch on Friday" maxLength={120}
                autoComplete="off" value={message} onChange={(event) => setMessage(event.target.value)} />
            </div>
          </div>
        </div>

        <div className="panel flex min-h-72 flex-col items-center justify-center gap-4 p-6 text-center">
          {ready ? (
            <>
              <div className="rounded-xl bg-white p-3">
                <QRCodeSVG value={url} size={176} title="Payment request QR code" />
              </div>
              <p className="max-w-full text-sm break-all text-gray-300">{url}</p>
              <CopyButton text={url} label="Copy link" className="btn-primary px-6 py-2.5" />
            </>
          ) : (
            <p className="text-gray-400">Add your address to see the link and QR code.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export default RequestPayment;
