import { formatEther, isAddress, parseEther } from "ethers";

const same = (a, b) => Boolean(a && b) && a.toLowerCase() === b.toLowerCase();

// view is "all", "sent" or "received".
export const filterRecords = (records, { query = "", view = "all", account = "" }) => {
  const words = query.trim().toLowerCase();
  return records.filter((record) => {
    if (view === "sent" && !same(record.from, account)) return false;
    if (view === "received" && !same(record.to, account)) return false;
    return [record.from, record.to, record.message, record.keyword].some((text) =>
      text.toLowerCase().includes(words)
    );
  });
};

export const summarize = (records) => ({
  count: records.length,
  total: formatEther(records.reduce((sum, { amount }) => sum + parseEther(amount), 0n)).replace(/\.0$/, ""),
  people: new Set(records.flatMap(({ from, to }) => [from.toLowerCase(), to.toLowerCase()])).size,
});

// Text that starts like a formula gets a quote mark, so spreadsheets do not run it.
const cell = (value) => {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export const toCsv = (records) =>
  [
    ["Time", "From", "To", "Amount (ETH)", "Keyword", "Message"],
    ...records.map((r) => [new Date(r.time).toISOString(), r.from, r.to, r.amount, r.keyword, r.message]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");

// The details sit after "#", so browsers do not send them to the web server.
export const buildRequestUrl = (base, { to, amount, message }) => {
  const params = new URLSearchParams({ to: to.trim() });
  if (amount.trim()) params.set("amount", amount.trim());
  if (message.trim()) params.set("message", message.trim());
  return `${base}#pay?${params}`;
};

export const readRequest = (hash) => {
  if (!hash.startsWith("#pay?")) return null;
  const params = new URLSearchParams(hash.slice(5));
  const to = params.get("to") || "";
  if (!isAddress(to)) return null;
  const amount = params.get("amount") || "";
  return {
    addressTo: to,
    amount: /^\d{1,9}(\.\d{1,18})?$/.test(amount) ? amount : "",
    message: (params.get("message") || "").slice(0, 120),
    keyword: "",
  };
};
