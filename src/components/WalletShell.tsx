import { useMemo, useState } from "react";
import { useWallet } from "../hooks/useWallet";
import { AccountSidebar } from "./wallet/AccountSidebar";
import { AccountOverview } from "./wallet/AccountOverview";
import { TransactionHistory } from "./wallet/TransactionHistory";
import { CreateHdWalletModal, ImportKeystoreModal, ImportMnemonicModal, ImportPrivateKeyModal } from "./wallet/AccountModals";
import { ExportAccountModal } from "./wallet/ExportAccountModal";
import { NetworkSelector } from "./wallet/NetworkSelector";
import { DappRequestModal } from "./wallet/DappRequestModal";

export function WalletShell() {
  const { state, actions, selectedAccount } = useWallet();
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [importModal, setImportModal] = useState<"mnemonic" | "privateKey" | "keystore" | null>(null);
  const [exportAccountId, setExportAccountId] = useState<string | null>(null);

  const exportAccount = useMemo(() => {
    if (!exportAccountId) {
      return undefined;
    }
    return state.accounts.find((account) => account.id === exportAccountId);
  }, [exportAccountId, state.accounts]);

  if (!state.isReady) {
    return <p className="loading">Initializing wallet…</p>;
  }

  return (
    <div className="wallet-shell">
      <AccountSidebar
        accounts={state.accounts}
        selectedAccountId={state.selectedAccountId}
        onSelect={actions.selectAccount}
        onCreateAccount={() => setCreateOpen(true)}
        onImportAccount={() => setImportModal("mnemonic")}
        onExportAccount={(accountId) => setExportAccountId(accountId)}
      />

      <main className="wallet-main">
        <header className="wallet-main__header">
          <NetworkSelector />
          <div className="wallet-main__actions">
            <button type="button" className="btn btn--secondary" onClick={() => setImportModal("mnemonic")}>
              Import mnemonic
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => setImportModal("privateKey")}>
              Import private key
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => setImportModal("keystore")}>
              Import keystore
            </button>
          </div>
        </header>

        {selectedAccount ? (
          <>
            <AccountOverview account={selectedAccount} />
            <TransactionHistory
              transactions={state.transactions.filter((tx) => tx.from === selectedAccount.address || tx.to === selectedAccount.address)}
              address={selectedAccount.address}
            />
          </>
        ) : (
          <section className="card">
            <header className="card__header">
              <h2>No account selected</h2>
            </header>
            <p>Create or import an account to get started.</p>
          </section>
        )}
      </main>

      <CreateHdWalletModal open={isCreateOpen} onClose={() => setCreateOpen(false)} />
      <ImportMnemonicModal open={importModal === "mnemonic"} onClose={() => setImportModal(null)} />
      <ImportPrivateKeyModal open={importModal === "privateKey"} onClose={() => setImportModal(null)} />
      <ImportKeystoreModal open={importModal === "keystore"} onClose={() => setImportModal(null)} />
      <ExportAccountModal account={exportAccount} open={exportAccountId !== null} onClose={() => setExportAccountId(null)} />
      <DappRequestModal />
    </div>
  );
}
