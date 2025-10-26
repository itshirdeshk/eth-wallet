import { useMemo } from "react";
import type { WalletAccount } from "../../wallet/types";
import { formatBalance, shortenAddress } from "../../utils/format";

interface AccountSidebarProps {
  accounts: WalletAccount[];
  selectedAccountId?: string;
  onSelect: (accountId: string) => void;
  onCreateAccount: () => void;
  onImportAccount: () => void;
  onExportAccount: (accountId: string) => void;
}

export function AccountSidebar({ accounts, selectedAccountId, onSelect, onCreateAccount, onImportAccount, onExportAccount }: AccountSidebarProps) {
  const sortedAccounts = useMemo(() => [...accounts].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [accounts]);

  return (
    <aside className="sidebar">
      <div className="sidebar__header">
        <h1>Wallet</h1>
        <p className="sidebar__subtitle">Manage your accounts and balances</p>
        <div className="sidebar__actions">
          <button type="button" className="btn btn--primary" onClick={onCreateAccount}>
            + New Account
          </button>
          <button type="button" className="btn btn--secondary" onClick={onImportAccount}>
            Import
          </button>
        </div>
      </div>

      <ul className="account-list">
        {sortedAccounts.map((account) => {
          const isSelected = account.id === selectedAccountId;
          const balance = account.lastSyncedBalanceWei ? `${formatBalance(account.lastSyncedBalanceWei)} ETH` : "Syncing…";
          return (
            <li key={account.id} className={`account-list__item ${isSelected ? "account-list__item--selected" : ""}`}>
              <button type="button" className="account-list__button" onClick={() => onSelect(account.id)}>
                <div>
                  <div className="account-list__label">{account.label}</div>
                  <div className="account-list__address">{shortenAddress(account.address)}</div>
                </div>
                <div className="account-list__balance">{balance}</div>
              </button>
              <button type="button" className="account-list__export" onClick={() => onExportAccount(account.id)}>
                Export
              </button>
            </li>
          );
        })}
      </ul>

      {sortedAccounts.length === 0 && <p className="sidebar__empty">No accounts yet. Create or import one to get started.</p>}
    </aside>
  );
}
