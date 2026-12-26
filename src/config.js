// The app only works on these networks, so real ETH can never be sent by mistake.
export const SEPOLIA_ID = 11155111;

export const NETWORKS = {
  [SEPOLIA_ID]: {
    name: "Sepolia test network",
    contract: "0x7B7663E0Dd7a3ad87b9762096c30E74518911CDc",
    explorer: "https://sepolia.etherscan.io",
    rpcs: ["https://ethereum-sepolia-rpc.publicnode.com", "https://sepolia.drpc.org"],
  },
};

// Local Hardhat / Ganache chain, available only while developing.
if (import.meta.env.DEV) {
  NETWORKS[31337] = {
    name: "Local test network",
    contract: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    explorer: null,
    rpcs: [],
  };
}

export const FAUCET_URL = "https://cloud.google.com/application/web3/faucet/ethereum/sepolia";
export const REPO_URL = "https://github.com/prova116/my-dapp";
