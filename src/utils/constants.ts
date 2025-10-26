export const STORAGE_KEYS = {
  accounts: "eth.wallet.accounts.v1",
  settings: "eth.wallet.settings.v1",
  mnemonicVault: "eth.wallet.mnemonic.v1",
  transactions: "eth.wallet.txhistory.v1",
} as const;

export const NETWORKS = {
  mainnet: {
    chainId: 1,
    name: "Mainnet",
    rpcUrls: ["https://eth.llamarpc.com", "https://rpc.flashbots.net"]
  },
  sepolia: {
    chainId: 11155111,
    name: "Sepolia",
    rpcUrls: [
      "https://ethereum-sepolia.publicnode.com",
      "https://sepolia.gateway.tenderly.co"
    ]
  },
  baseSepolia: {
    chainId: 84532,
    name: "Base Sepolia",
    rpcUrls: ["https://sepolia.base.org"]
  }
} as const;

export type SupportedNetwork = keyof typeof NETWORKS;

export const DEFAULT_NETWORK: SupportedNetwork = "mainnet";
