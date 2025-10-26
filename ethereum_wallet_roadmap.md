# Ethereum Browser Wallet Project Roadmap

This document outlines a full roadmap for building a production-ready Ethereum browser wallet using Node.js, TypeScript, React, and Ethers.js v6.

---

## Phase 1 — Core Wallet Infrastructure

### 1. Project Setup
- **Stack**: Node.js + TypeScript + React + Ethers.js v6
- **Tools**: Vite (for React), ts-node (for backend scripts), dotenv
- **Modules**:
  - `wallet/hdwallet.ts` — HD wallet derivation
  - `wallet/keystore.ts` — Encrypted keystore storage
  - `blockchain/provider.ts` — RPC provider setup
  - `blockchain/transaction.ts` — Transaction creation & sending

✅ Output: Functional local wallet scaffold

### 2. HD Wallet + Keystore
- BIP-39 mnemonic → HDNodeWallet → Wallet
- AES + scrypt password-protected keystore
- Decrypt/restore flow
- Tests: Generate wallet, encrypt, decrypt → addresses match

### 3. Provider & Balance
- Public RPC connection: Alchemy, Infura, or any public RPC
- Wallet connect: `wallet.connect(provider)`
- Fetch balance: `provider.getBalance(wallet.address)`
- Network info: `provider.getNetwork()`
- ✅ Testnet ready (Sepolia)

---

## Phase 2 — Transactions

### 4. Basic ETH Transfer
- Transaction creation: `to`, `value`, `gasLimit`
- Send + wait confirmation: `wallet.sendTransaction(tx)`
- Logging: Hash + block number

### 5. EIP-1559 Dynamic Fees
- Estimate gas dynamically: `wallet.estimateGas(tx)`
- Fetch network base fee: `provider.getBlock("latest").baseFeePerGas`
- Max fee + priority fee calculation
- ✅ Produces MetaMask-style transactions

---

## Phase 3 — Wallet UX & Account Management

### 6. Multiple Accounts
- Derivation paths: `m/44'/60'/0'/0/i`
- Store multiple addresses securely
- Label accounts for clarity

### 7. Import / Export
- Import: mnemonic, private key, JSON keystore
- Export: JSON keystore
- Encrypted storage

### 8. Wallet State
- Local storage: last selected account
- Nonce tracking: for concurrent transactions
- Transaction history: local storage or fetch via RPC

---

## Phase 4 — Advanced Features

### 9. ERC-20 / ERC-721 Support
- Token balances: `contract.balanceOf(wallet.address)`
- Token transfer: `contract.transfer(to, amount)`
- Dynamic gas estimation

### 10. Sign Messages & EIP-712
- `signMessage()` for authentication
- `signTypedData()` for structured signing

### 11. Notifications & UX
- Pending tx indicator
- Transaction confirmations
- Error messages: insufficient funds, network mismatch, gas too low

---

## Phase 5 — Browser Wallet UI

### 12. UI Components
- Dashboard: account, balance, network info
- Send ETH / Tokens: form with dynamic gas and balance check
- Transaction history table
- Add / remove accounts

### 13. Integrate dApps
- Implement `window.ethereum` API interface
  - `eth_requestAccounts`
  - `eth_sendTransaction`
  - `eth_signMessage` / `eth_signTypedData`

---

## Phase 6 — Security & Production Practices

### 14. Security Best Practices
- Never log private keys or mnemonics
- Use scrypt / AES keystore with strong password
- Optional: Hardware wallet support (Ledger, Trezor)

### 15. Reliability & Network
- Fallback RPC endpoints
- Retry on failures, rate-limit handling
- Auto-detect network mismatch

### 16. Testing
- Unit tests: wallet + keystore + transaction functions
- Testnets first: Sepolia, Goerli, Base Sepolia
- Mock transactions for automated tests

---

## Optional Future Enhancements
- QR code for address sharing
- Multi-chain support: Polygon, Arbitrum
- Token swap / DeFi integration
- Browser extension build for real dApp usage

---

## Project Architecture Diagram (High-Level)

```
+------------------+        +------------------+
|   React Frontend  | <----> | Wallet Module     |
|  Dashboard / UI  |        | hdwallet.ts       |
+------------------+        | keystore.ts       |
                             +------------------+
                                    |
                                    v
                             +------------------+
                             | Blockchain Layer  |
                             | provider.ts       |
                             | transaction.ts    |
                             +------------------+
                                    |
                                    v
                             +------------------+
                             | Ethereum Network  |
                             | Mainnet / Testnet |
                             +------------------+
```

