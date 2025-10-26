import { useWalletStore } from "../state/walletStore";

export function useWallet() {
  const { state, actions, service } = useWalletStore();
  const selectedAccount = state.accounts.find((account) => account.id === state.selectedAccountId);

  return {
    state,
    actions,
    service,
    selectedAccount,
  };
}
