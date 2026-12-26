import { FaGithub } from "react-icons/fa";
import { REPO_URL } from "../config";

const Footer = () => (
  <footer className="border-t border-white/10 bg-[#0f0e13]">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-gray-400">
      <p>My DApp, a learning project by Sumaiya Aftab. Test networks only.</p>
      <a href={REPO_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-gray-200 hover:text-white">
        <FaGithub aria-hidden="true" /> Source code
      </a>
    </div>
  </footer>
);

export default Footer;
