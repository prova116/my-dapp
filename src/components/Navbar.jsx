import { SiEthereum } from "react-icons/si";
import { useTransactions } from "../context/TransactionContext";
import { shortenAddress } from "../utils/shortenAddress";

const links = [
  ["Send", "#send"],
  ["Request", "#request"],
  ["Transactions", "#transactions"],
  ["How it works", "#how"],
];

const Navbar = () => {
  const { account, demo, connect } = useTransactions();

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0f0e13]/85 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <a href="#send" className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2952e3]">
            <SiEthereum aria-hidden="true" />
          </span>
          My DApp
        </a>
        <ul className="hidden gap-8 text-sm text-gray-300 md:flex">
          {links.map(([title, href]) => (
            <li key={href}>
              <a href={href} className="hover:text-white">{title}</a>
            </li>
          ))}
        </ul>
        {account ? (
          <span className="rounded-full border border-white/20 px-4 py-2 text-sm">
            {demo ? "Demo account" : shortenAddress(account)}
          </span>
        ) : (
          <button type="button" onClick={connect} className="btn-primary px-4 py-2 text-sm">
            Connect wallet
          </button>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
