import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { walletService, type WalletServiceState, type WalletService } from "../services/walletService";
import { notifyAccountsChanged, notifyChainChanged } from "../extension/ethereumProvider";
import type { MnemonicVault, TokenBalance, TokenMetadata, TransactionRecord, WalletAccount, WalletSettings } from "../wallet/types";

interface WalletStoreState {
  isReady: boolean;
  accounts: WalletAccount[];
  selectedAccountId?: string;
  settings: WalletSettings;
  mnemonicVault?: MnemonicVault;
  transactions: TransactionRecord[];
  lastError?: string;
}

interface WalletActions {
  selectAccount: (accountId: string) => void;
  refresh: () => Promise<void>;
  createHdAccount: WalletService["createHdAccount"];
  createFromPrivateKey: WalletService["createFromPrivateKey"];
  importFromKeystore: WalletService["importFromKeystore"];
  removeAccount: WalletService["removeAccount"];
  renameAccount: WalletService["renameAccount"];
  refreshBalance: WalletService["refreshBalance"];
  refreshAllBalances: WalletService["refreshAllBalances"];
  persistMnemonic: WalletService["persistMnemonic"];
  unlockMnemonic: WalletService["unlockMnemonic"];
  setNetwork: WalletService["setNetwork"];
  sendTransaction: WalletService["sendTransaction"];
  previewTransaction: WalletService["previewTransaction"];
  fetchFeeData: WalletService["fetchFeeData"];
  getTokenBalances: (accountId: string, tokens: TokenMetadata[]) => Promise<TokenBalance[]>;
  reset: WalletService["reset"];
}

interface WalletContextValue {
  state: WalletStoreState;
  actions: WalletActions;
  service: WalletService;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

function snapshotToState(snapshot: WalletServiceState, prev?: WalletStoreState): WalletStoreState {
  const selectedAccountId = (() => {
    if (prev?.selectedAccountId && snapshot.accounts.some((account) => account.id === prev.selectedAccountId)) {
      return prev.selectedAccountId;
    }

    return snapshot.accounts[0]?.id;
  })();

  return {
    isReady: true,
    accounts: snapshot.accounts,
    selectedAccountId,
    settings: snapshot.settings,
    mnemonicVault: snapshot.mnemonicVault,
    transactions: snapshot.transactions,
    lastError: prev?.lastError,
  };
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletStoreState>({
    isReady: false,
    accounts: [],
    settings: walletService.snapshot().settings,
    transactions: [],
  });

  useEffect(() => {
    let cancelled = false;

    walletService.initialize()
      .then((snapshot) => {
        if (cancelled) {
          return;
        }
        setState((prev) => snapshotToState(snapshot, prev));
        notifyAccountsChanged(snapshot.accounts.map((account) => account.address));
        walletService.currentProvider.getNetwork().then((network) => notifyChainChanged(network.chainId)).catch(console.error);
      })
      .catch((error) => {
        console.error("Failed to initialize wallet service", error);
        if (!cancelled) {
          setState((prev) => ({ ...prev, lastError: error instanceof Error ? error.message : String(error) }));
        }
      });

    const unsubscribe = walletService.subscribe(() => {
      const snapshot = walletService.snapshot();
      setState((prev) => snapshotToState(snapshot, prev));
      notifyAccountsChanged(snapshot.accounts.map((account) => account.address));
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const actions = useMemo<WalletActions>(() => ({
    selectAccount: (accountId: string) => {
      setState((prev) => ({ ...prev, selectedAccountId: accountId }));
    },
    refresh: async () => {
      setState((prev) => ({ ...prev, lastError: undefined }));
      const snapshot = walletService.snapshot();
      setState((prev) => snapshotToState(snapshot, prev));
    },
    createHdAccount: async (...args) => {
      const result = await walletService.createHdAccount(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
      return result;
    },
    createFromPrivateKey: async (...args) => {
      const account = await walletService.createFromPrivateKey(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
      return account;
    },
    importFromKeystore: async (...args) => {
      const account = await walletService.importFromKeystore(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
      return account;
    },
    removeAccount: async (...args) => {
      await walletService.removeAccount(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
    },
    renameAccount: async (...args) => {
      await walletService.renameAccount(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
    },
    refreshBalance: async (...args) => walletService.refreshBalance(...args),
    refreshAllBalances: async (...args) => walletService.refreshAllBalances(...args),
    persistMnemonic: async (...args) => {
      await walletService.persistMnemonic(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
    },
    unlockMnemonic: async (...args) => walletService.unlockMnemonic(...args),
    setNetwork: async (...args) => {
      await walletService.setNetwork(...args);
      const snapshot = walletService.snapshot();
      setState((prev) => snapshotToState(snapshot, prev));
      walletService.currentProvider
        .getNetwork()
        .then((network) => notifyChainChanged(network.chainId))
        .catch(console.error);
    },
    sendTransaction: async (...args) => walletService.sendTransaction(...args),
    previewTransaction: async (...args) => walletService.previewTransaction(...args),
    fetchFeeData: async (...args) => walletService.fetchFeeData(...args),
    getTokenBalances: async (...args) => walletService.getTokenBalances(...args),
    reset: (...args) => {
      walletService.reset(...args);
      setState((prev) => snapshotToState(walletService.snapshot(), prev));
    },
  }), []);

  const value = useMemo<WalletContextValue>(() => ({ state, actions, service: walletService }), [state, actions]);

  useEffect(() => {
    if (!state.isReady) {
      return;
    }

    walletService.refreshAllBalances().catch(console.error);
  }, [state.isReady]);

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWalletStore() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error("useWalletStore must be used within WalletProvider");
  }
  return context;
}
