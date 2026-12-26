# My DApp

A small Ethereum app I built while learning Web3. You connect a wallet, send **test ETH** with a short message, and a smart contract on the **Sepolia test network** keeps the record.

**Live site:** [cypro23.netlify.app](https://cypro23.netlify.app)

> This is a learning project. It works only on test networks, so no real money is involved.

## Features

- Connect a MetaMask wallet
- See your wallet balance, with a link to free test ETH
- Send test ETH and save the record in one transaction, with one confirmation
- Read the saved records from the contract, even without a wallet
- Create a payment request link and QR code that fills in the form for the sender
- Search and filter the records, see totals, and download them as a CSV file
- Demo mode that shows every step without a wallet or a blockchain
- Sending is blocked on any network other than Sepolia, with a button to switch
- Form checks and clear messages for each step
- Works on phones and computers

## Built with

- **React** and **Vite**
- **Tailwind CSS**
- **ethers.js** for talking to the wallet and the smart contract
- **Solidity** for the smart contract
- **MetaMask** for signing
- **Vitest** and **GitHub Actions** for automatic tests
- **Netlify** for hosting

## The smart contract

[`contracts/PaymentLedger.sol`](contracts/PaymentLedger.sol) does two things in one transaction:

1. It saves the sender, receiver, amount, message, keyword and time.
2. It passes the ETH on to the receiver.

If either part fails, both are undone. Every record is therefore a real payment, and the contract never keeps any ETH.

**Contract on Sepolia:** [`0xd6B75A7b54b153ca4f4DFDC8379FF89922b8fbb7`](https://sepolia.etherscan.io/address/0xd6B75A7b54b153ca4f4DFDC8379FF89922b8fbb7)

The first version, [`contracts/Transactions.sol`](contracts/Transactions.sol), only saved what the sender typed in, and the ETH went in a separate transaction. It is still on Sepolia at [`0x7B7663E0Dd7a3ad87b9762096c30E74518911CDc`](https://sepolia.etherscan.io/address/0x7B7663E0Dd7a3ad87b9762096c30E74518911CDc).

The contract is a learning project and has not had a professional security audit.

### Compile and deploy

```bash
npm run compile
npm run dev
```

Then open `http://localhost:5173/deploy.html`, connect MetaMask on Sepolia and press Deploy. Put the new address in `src/config.js`. This page is only for development and is not part of the live site.

## Run it on your computer

```bash
git clone https://github.com/prova116/my-dapp.git
cd my-dapp
npm install
npm run dev
```

Run the tests with `npm test`.

To send test ETH, switch MetaMask to Sepolia and get free test ETH from a Sepolia faucet.

GIFs are optional. Copy `.env.example` to `.env` and add a free [Giphy](https://developers.giphy.com) key. Without a key, the app draws its own picture for each keyword.

## Credits

The idea and the first design follow the Krypt tutorial project. I used AI tools to help with the code, fix problems and improve the app.

## License

MIT
