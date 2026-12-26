# My DApp

A small Ethereum app I built while learning Web3. You connect a wallet, send **test ETH** with a short message, and a smart contract on the **Sepolia test network** keeps the record.

**Live site:** [cypro23.netlify.app](https://cypro23.netlify.app)

> This is a learning project. It works only on test networks, so no real money is involved.

## Features

- Connect a MetaMask wallet
- See your wallet balance, with a link to free test ETH
- Send test ETH and save the address, amount, keyword, message and time in a smart contract
- Read the saved records from the contract, even without a wallet
- Create a payment request link and QR code that fills in the form for the sender
- Search and filter the records, see totals, and download them as a CSV file
- Save the record again if the payment went through but the record did not
- Demo mode that shows every step without a wallet or a blockchain
- Sending is blocked on any network other than Sepolia, with a button to switch
- Form checks and clear messages for each step
- Works on phones and computers

## Built with

- **React** and **Vite**
- **Tailwind CSS**
- **ethers.js** for talking to the wallet and the smart contract
- **MetaMask** for signing
- **Vitest** and **GitHub Actions** for automatic tests
- **Netlify** for hosting

## How a transaction works

1. The app checks the network, and checks that the record can be saved.
2. You confirm the payment in your wallet, and the test ETH goes straight to the other person.
3. You confirm a second time, and the contract saves the record.

These are two separate transactions. The contract only stores the details and never holds any ETH. The records are what the sender typed in, so they are not proof of payment.

**Contract on Sepolia:** [`0x7B7663E0Dd7a3ad87b9762096c30E74518911CDc`](https://sepolia.etherscan.io/address/0x7B7663E0Dd7a3ad87b9762096c30E74518911CDc)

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
