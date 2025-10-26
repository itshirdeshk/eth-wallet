import type { FeeData, TransactionRequest } from "ethers";
import type { SupportedNetwork } from "../utils/constants";

export type AccountSource = "mnemonic" | "privateKey" | "keystore";

export interface WalletAccount {
  id: string;
  address: string;
  label: string;
  type: AccountSource;
  derivationPath?: string;
  index?: number;
  encryptedKeystore: string;
  createdAt: string;
  updatedAt: string;
  lastSyncedBalanceWei?: string;
  lastSyncedAt?: string;
}

export interface MnemonicVault {
  id: string;
  encryptedMnemonic: string;
  createdAt: string;
  updatedAt: string;
  accountIds: string[];
}

export interface WalletSettings {
  network: SupportedNetwork;
  autoLockMinutes: number;
}

export interface SendTransactionInput {
  to: string;
  value: string;
  gasLimit?: string;
  data?: string;
  maxPriorityFeePerGas?: string;
  maxFeePerGas?: string;
  nonce?: number;
}

export interface PreparedTransaction {
  chainId: number;
  feeData: FeeData;
  gasEstimate: bigint;
  request: TransactionRequest;
}

export type TransactionStatus = "pending" | "confirmed" | "failed";

export interface TransactionRecord {
  hash: string;
  from: string;
  to: string;
  chainId: number;
  nonce: number;
  value: string;
  gasLimit: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  createdAt: string;
  updatedAt: string;
  status: TransactionStatus;
  blockNumber?: number;
  errorMessage?: string;
  explorerUrl?: string;
  description?: string;
}

export interface TokenMetadata {
  address: string;
  symbol: string;
  decimals: number;
  name?: string;
  chainId: number;
  type: "erc20" | "erc721";
}

export interface TokenBalance {
  token: TokenMetadata;
  raw: string;
  formatted: string;
}
