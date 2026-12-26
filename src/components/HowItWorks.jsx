import { BsShieldCheck } from "react-icons/bs";
import { FaWallet } from "react-icons/fa";
import { HiOutlineDocumentText } from "react-icons/hi";

const cards = [
  {
    icon: <FaWallet fontSize={19} aria-hidden="true" />,
    color: "bg-[#2952e3]",
    title: "Your wallet signs",
    text: "MetaMask asks you to confirm once. The app never sees your private key.",
  },
  {
    icon: <HiOutlineDocumentText fontSize={19} aria-hidden="true" />,
    color: "bg-[#7a3be0]",
    title: "The contract sends and saves",
    text: "One transaction passes on the ETH and saves the record. If one part fails, both are undone.",
  },
  {
    icon: <BsShieldCheck fontSize={19} aria-hidden="true" />,
    color: "bg-[#c9343f]",
    title: "Test network only",
    text: "Sending works only on Sepolia, where ETH is free and has no real value.",
  },
];

const HowItWorks = () => (
  <section id="how" className="gradient-bg-services scroll-mt-16">
    <div className="mx-auto max-w-6xl px-5 py-16">
      <h2 className="text-3xl font-semibold">How it works</h2>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {cards.map(({ icon, color, title, text }) => (
          <article key={title} className="panel p-5">
            <span className={`flex h-10 w-10 items-center justify-center rounded-full ${color}`}>
              {icon}
            </span>
            <h3 className="mt-4 text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-sm text-gray-300">{text}</p>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorks;
