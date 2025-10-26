import { Wallet } from "ethers";
import { deriveWallet, generateMnemonic } from "../wallet/hdwallet";
import { decryptWallet, encryptWallet } from "../wallet/keystore";
import { providerManager, type ProviderManager } from "../wallet/provider";
import { fetchFeeData, prepareTransaction, sendTransaction } from "../wallet/transaction";
import { fetchTokenBalance } from "../wallet/tokens";
import type { MnemonicVault, PreparedTransaction, SendTransactionInput, TokenBalance, TokenMetadata, TransactionRecord, WalletAccount, WalletSettings } from "../wallet/types";
import { DEFAULT_NETWORK, STORAGE_KEYS, type SupportedNetwork } from "../utils/constants";
import { decryptText, encryptText } from "../utils/crypto";
import { createLogger } from "../utils/logger";
import { readStorageJSON, removeStorageKey, writeStorageJSON } from "../utils/storage";

const logger = createLogger({ namespace: "wallet-service" });

const DEFAULT_SETTINGS: WalletSettings = {
    network: DEFAULT_NETWORK,
    autoLockMinutes: 15,
};

function createId() {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
        return crypto.randomUUID();
    }

    return `id-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

function nowIso() {
    return new Date().toISOString();
}

export interface WalletServiceState {
    accounts: WalletAccount[];
    settings: WalletSettings;
    mnemonicVault?: MnemonicVault;
    transactions: TransactionRecord[];
}

export interface CreateHdWalletOptions {
    password: string;
    label?: string;
    mnemonic?: string;
    persistMnemonic?: boolean;
    wordCount?: 12 | 24;
}

export interface CreatePrivateKeyOptions {
    password: string;
    privateKey: string;
    label?: string;
}

export interface ImportKeystoreOptions {
    password: string;
    keystoreJson: string;
    label?: string;
}

export interface SendTransactionOptions {
    accountId: string;
    password: string;
    transaction: SendTransactionInput;
}

export interface WalletUnlockResult {
    wallet: Wallet;
    account: WalletAccount;
}

export class WalletService {
    private accounts: WalletAccount[] = [];

    private mnemonicVault?: MnemonicVault;

    private transactions: TransactionRecord[] = [];

    private settings: WalletSettings = DEFAULT_SETTINGS;

    private listeners = new Set<() => void>();

    private providers: ProviderManager;

    constructor(providers: ProviderManager = providerManager) {
        this.providers = providers;
        this.providers.onNetworkChanged(() => {
            this.refreshAllBalances().catch((error) => logger.warn("Failed to refresh balances after network change", error));
        });
    }

    subscribe(listener: () => void) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    private emit() {
        this.listeners.forEach((listener) => listener());
    }

    async initialize() {
        this.accounts = readStorageJSON<WalletAccount[]>(STORAGE_KEYS.accounts, []);
        this.transactions = readStorageJSON<TransactionRecord[]>(STORAGE_KEYS.transactions, []);
        this.settings = readStorageJSON<WalletSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
        this.mnemonicVault = readStorageJSON<MnemonicVault | undefined>(STORAGE_KEYS.mnemonicVault, undefined);

        if (this.providers.currentNetworkKey !== this.settings.network) {
            await this.providers.setNetwork(this.settings.network).catch((error) => logger.error("Failed to set saved network", error));
        }

        return this.snapshot();
    }

    snapshot(): WalletServiceState {
        return {
            accounts: [...this.accounts],
            settings: { ...this.settings },
            mnemonicVault: this.mnemonicVault ? { ...this.mnemonicVault } : undefined,
            transactions: [...this.transactions],
        };
    }

    getAccount(accountId: string) {
        return this.accounts.find((account) => account.id === accountId);
    }

    private saveAccounts() {
        writeStorageJSON(STORAGE_KEYS.accounts, this.accounts);
    }

    private saveTransactions() {
        writeStorageJSON(STORAGE_KEYS.transactions, this.transactions);
    }

    private saveSettings() {
        writeStorageJSON(STORAGE_KEYS.settings, this.settings);
    }

    private saveMnemonicVault() {
        if (!this.mnemonicVault) {
            removeStorageKey(STORAGE_KEYS.mnemonicVault);
            return;
        }

        writeStorageJSON(STORAGE_KEYS.mnemonicVault, this.mnemonicVault);
    }

    async setNetwork(network: SupportedNetwork, rpcUrls?: string[]) {
        await this.providers.setNetwork(network, rpcUrls);
        this.settings = { ...this.settings, network };
        this.saveSettings();
        this.emit();
        await this.refreshAllBalances();
    }

    get currentProvider() {
        return this.providers.currentProvider;
    }

    async createHdAccount(options: CreateHdWalletOptions) {
        const mnemonic = options.mnemonic ?? generateMnemonic(options.wordCount ?? 12);
        const index = this.nextDerivationIndex();
        const hdWallet = deriveWallet(mnemonic, index);

        const encryptedKeystore = await encryptWallet(hdWallet, options.password);
        const account: WalletAccount = {
            id: createId(),
            address: hdWallet.address,
            label: options.label ?? `Account ${this.accounts.length + 1}`,
            type: "mnemonic",
            derivationPath: hdWallet.path ?? undefined,
            index,
            encryptedKeystore,
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };

        this.accounts.push(account);
        this.saveAccounts();

        if (options.persistMnemonic) {
            await this.persistMnemonic(mnemonic, options.password, account.id);
        }

        this.emit();

        return { account, mnemonic };
    }

    async createFromPrivateKey(options: CreatePrivateKeyOptions) {
        const wallet = new Wallet(options.privateKey);
        const encryptedKeystore = await encryptWallet(wallet, options.password);

        const account: WalletAccount = {
            id: createId(),
            address: wallet.address,
            label: options.label ?? `Imported ${shorten(wallet.address)}`,
            type: "privateKey",
            encryptedKeystore,
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };

        this.accounts.push(account);
        this.saveAccounts();
        this.emit();

        return account;
    }

    async importFromKeystore(options: ImportKeystoreOptions) {
        const wallet = await decryptWallet(options.keystoreJson, options.password);
        const encryptedKeystore = await encryptWallet(wallet, options.password);

        const account: WalletAccount = {
            id: createId(),
            address: wallet.address,
            label: options.label ?? `Imported ${shorten(wallet.address)}`,
            type: "keystore",
            encryptedKeystore,
            createdAt: nowIso(),
            updatedAt: nowIso(),
        };

        this.accounts.push(account);
        this.saveAccounts();
        this.emit();

        return account;
    }

    async persistMnemonic(mnemonic: string, password: string, accountId: string) {
        const encryptedMnemonic = await encryptText(password, mnemonic);
        const now = nowIso();
        if (!this.mnemonicVault) {
            this.mnemonicVault = {
                id: createId(),
                encryptedMnemonic,
                createdAt: now,
                updatedAt: now,
                accountIds: [accountId],
            };
        } else {
            this.mnemonicVault = {
                ...this.mnemonicVault,
                encryptedMnemonic,
                updatedAt: now,
                accountIds: Array.from(new Set([...this.mnemonicVault.accountIds, accountId])),
            };
        }

        this.saveMnemonicVault();
        this.emit();
    }

    async unlockMnemonic(password: string) {
        if (!this.mnemonicVault) {
            throw new Error("No mnemonic vault found");
        }

        return decryptText(password, this.mnemonicVault.encryptedMnemonic);
    }

    private nextDerivationIndex() {
        const indices = this.accounts
            .filter((account) => account.type === "mnemonic" && typeof account.index === "number")
            .map((account) => account.index ?? 0);

        if (indices.length === 0) {
            return 0;
        }

        return Math.max(...indices) + 1;
    }

    async removeAccount(accountId: string) {
        this.accounts = this.accounts.filter((account) => account.id !== accountId);
        this.saveAccounts();
        this.emit();
    }

    async renameAccount(accountId: string, label: string) {
        const account = this.getAccount(accountId);
        if (!account) {
            throw new Error("Account not found");
        }

        account.label = label;
        account.updatedAt = nowIso();
        this.saveAccounts();
        this.emit();
    }

    async unlockAccount(accountId: string, password: string): Promise<WalletUnlockResult> {
        const account = this.getAccount(accountId);
        if (!account) {
            throw new Error("Account not found");
        }

        const wallet = await decryptWallet(account.encryptedKeystore, password);
        const connected = wallet.connect(this.providers.currentProvider);
        return { wallet: connected, account };
    }

    async refreshBalance(accountId: string) {
        const account = this.getAccount(accountId);
        if (!account) {
            throw new Error("Account not found");
        }

        const provider = this.providers.currentProvider;
        const balance = await provider.getBalance(account.address);
        account.lastSyncedBalanceWei = balance.toString();
        account.lastSyncedAt = nowIso();
        this.saveAccounts();
        this.emit();
        return balance;
    }

    async refreshAllBalances() {
        await Promise.allSettled(this.accounts.map((account) => this.refreshBalance(account.id)));
    }

    listTransactions() {
        return [...this.transactions];
    }

    private recordTransaction(tx: TransactionRecord) {
        this.transactions = [tx, ...this.transactions].slice(0, 100);
        this.saveTransactions();
        this.emit();
    }

    async sendTransaction(options: SendTransactionOptions) {
        const { wallet, account } = await this.unlockAccount(options.accountId, options.password);
        const { response, receipt } = await sendTransaction(wallet, options.transaction);

        const chainIdValue = response.chainId ?? (await this.providers.getNetworkInfo()).chainId;
        const chainId = typeof chainIdValue === "bigint" ? Number(chainIdValue) : chainIdValue ?? 0;

        const record: TransactionRecord = {
            hash: response.hash,
            from: account.address,
            to: options.transaction.to,
            chainId,
            nonce: response.nonce,
            value: options.transaction.value,
            gasLimit: response.gasLimit?.toString() ?? "0",
            maxFeePerGas: response.maxFeePerGas?.toString(),
            maxPriorityFeePerGas: response.maxPriorityFeePerGas?.toString(),
            createdAt: nowIso(),
            updatedAt: nowIso(),
            status: receipt?.status === 1 ? "confirmed" : "failed",
            blockNumber: receipt?.blockNumber,
            explorerUrl: this.buildExplorerUrl(response.hash),
        };

        this.recordTransaction(record);
        await this.refreshBalance(account.id);
        return { response, receipt };
    }

    async previewTransaction(accountId: string, password: string, transaction: SendTransactionInput): Promise<PreparedTransaction> {
        const { wallet } = await this.unlockAccount(accountId, password);
        return prepareTransaction(wallet, transaction);
    }

    private buildExplorerUrl(hash: string) {
        const network = NETWORK_EXPLORERS[this.settings.network];
        if (!network) {
            return undefined;
        }

        return `${network}/tx/${hash}`;
    }

    async fetchFeeData() {
        return fetchFeeData();
    }

    async getTokenBalances(accountId: string, tokens: TokenMetadata[]): Promise<TokenBalance[]> {
        const account = this.getAccount(accountId);
        if (!account) {
            throw new Error("Account not found");
        }

        const balances = await Promise.all(tokens.map((token) => fetchTokenBalance(account.address, token)));
        return balances;
    }

    reset() {
        this.accounts = [];
        this.transactions = [];
        this.mnemonicVault = undefined;
        this.settings = DEFAULT_SETTINGS;
        removeStorageKey(STORAGE_KEYS.accounts);
        removeStorageKey(STORAGE_KEYS.transactions);
        removeStorageKey(STORAGE_KEYS.mnemonicVault);
        removeStorageKey(STORAGE_KEYS.settings);
        this.emit();
    }
}

const NETWORK_EXPLORERS: Partial<Record<SupportedNetwork, string>> = {
    mainnet: "https://etherscan.io",
    sepolia: "https://sepolia.etherscan.io",
    baseSepolia: "https://base-sepolia.blockscout.com",
};

function shorten(address: string) {
    return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export const walletService = new WalletService();
