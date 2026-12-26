import { useState } from "react";
import { useTransactions } from "../context/TransactionContext";
import useGif from "../hooks/useGif";
import { shortenAddress } from "../utils/shortenAddress";
import { filterRecords, summarize, toCsv } from "../utils/records";

const PAGE = 9;

const VIEWS = [
  ["all", "All"],
  ["sent", "Sent"],
  ["received", "Received"],
];

const download = (records) => {
  // The first character helps Excel read Bangla and emoji correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(records)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "my-dapp-transactions.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// The same keyword always gets the same colours.
const hueOf = (text) => [...text].reduce((sum, char) => (sum * 31 + char.codePointAt(0)) % 360, 7);

const Picture = ({ keyword }) => {
  const gif = useGif(keyword);
  if (gif) return <img src={gif} alt={keyword} loading="lazy" className="h-40 w-full object-cover" />;
  const hue = hueOf(keyword);
  return (
    <div
      className="flex h-40 items-center justify-center px-4 text-center text-2xl font-semibold break-words"
      style={{ background: `linear-gradient(135deg, hsl(${hue} 60% 32%), hsl(${(hue + 60) % 360} 60% 24%))` }}
    >
      <span className="line-clamp-2 max-w-full">{keyword}</span>
    </div>
  );
};

const Address = ({ label, value, explorer }) => (
  <p className="text-sm text-gray-300">
    {label}{" "}
    {explorer ? (
      <a
        href={`${explorer}/address/${value}`}
        target="_blank"
        rel="noreferrer"
        className="text-blue-300 underline-offset-2 hover:underline"
      >
        {shortenAddress(value)}
      </a>
    ) : (
      <span className="text-white">{shortenAddress(value)}</span>
    )}
  </p>
);

const Card = ({ record, explorer }) => (
  <article className="panel overflow-hidden">
    <Picture keyword={record.keyword} />
    <div className="p-5">
      <p className="text-xl font-semibold break-all">{record.amount} ETH</p>
      <p className="mt-1 mb-3 break-words">{record.message}</p>
      <Address label="From" value={record.from} explorer={explorer} />
      <Address label="To" value={record.to} explorer={explorer} />
      <p className="mt-3 text-sm text-gray-400">
        {new Date(record.time).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
      </p>
    </div>
  </article>
);

const Transactions = () => {
  const { records, loading, loadError, demo, network, account, refresh } = useTransactions();
  const [shown, setShown] = useState(PAGE);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const activeView = account ? view : "all";
  const found = filterRecords(records, { query, view: activeView, account });
  const { count, total, people } = summarize(found);
  const explorer = demo ? null : network.explorer;

  return (
    <section id="transactions" className="gradient-bg-transactions scroll-mt-16">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold">Latest transactions</h2>
            <p className="mt-2 text-sm text-gray-300">
              {demo ? "Demo records, kept only in this tab." : `Read from the smart contract on the ${network.name}.`}{" "}
              {explorer && (
                <a
                  href={`${explorer}/address/${network.contract}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-300 underline-offset-2 hover:underline"
                >
                  View the contract
                </a>
              )}
            </p>
          </div>
          {!demo && (
            <button type="button" onClick={refresh} disabled={loading} className="btn-outline px-4 py-2 text-sm">
              {loading ? "Loading..." : "Refresh"}
            </button>
          )}
        </div>

        {loadError ? (
          <p className="panel mt-8 p-6 text-gray-300">Could not load the records. Please try Refresh.</p>
        ) : records.length ? (
          <>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search message, keyword or address"
                aria-label="Search transactions"
                className="field sm:max-w-xs"
              />
              {account && (
                <div className="flex rounded-full border border-white/20 p-1" role="group" aria-label="Filter transactions">
                  {VIEWS.map(([id, title]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={activeView === id}
                      onClick={() => setView(id)}
                      className={`cursor-pointer rounded-full px-4 py-1.5 text-sm ${activeView === id ? "bg-[#2952e3]" : "text-gray-300 hover:text-white"}`}
                    >
                      {title}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => download(found)}
                disabled={!found.length}
                className="btn-outline px-4 py-2 text-sm sm:ml-auto"
              >
                Download CSV
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-3">
              {[["Records", count], ["Total ETH", total], ["Addresses", people]].map(([label, value]) => (
                <div key={label} className="panel px-4 py-3">
                  <dt className="text-sm text-gray-400">{label}</dt>
                  <dd className="text-lg font-semibold break-all sm:text-xl">{value}</dd>
                </div>
              ))}
            </dl>

            {!found.length && <p className="panel mt-5 p-6 text-gray-300">No records match your search.</p>}
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {found.slice(0, shown).map((record, index) => (
                <Card key={`${record.time}-${found.length - index}`} record={record} explorer={explorer} />
              ))}
            </div>
            {found.length > shown && (
              <button type="button" onClick={() => setShown(shown + PAGE)} className="btn-outline mt-8 px-6 py-3">
                Show more
              </button>
            )}
          </>
        ) : (
          <p className="panel mt-8 p-6 text-gray-300">
            {loading ? "Loading the records..." : "No records yet. Send the first one!"}
          </p>
        )}
      </div>
    </section>
  );
};

export default Transactions;
