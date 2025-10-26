import { useMemo, useState } from "react";
import { parseEther } from "ethers";
import type { TokenBalance, TokenMetadata, WalletAccount } from "../../wallet/types";
import { copyToClipboard } from "../../utils/clipboard";
import { formatBalance, shortenAddress } from "../../utils/format";
import { getDefaultTokens } from "../../wallet/tokens";
import { useWallet } from "../../hooks/useWallet";
import { Modal } from "../common/Modal";

interface AccountOverviewProps {
  account: WalletAccount;
}

interface SendFormState {
  to: string;
  amount: string;
  password: string;
  status?: string;
  error?: string;
}

export function AccountOverview({ account }: AccountOverviewProps) {
  const { state, actions, service } = useWallet();
  const [isSending, setIsSending] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
  const [signMessage, setSignMessage] = useState("");
  const [signPassword, setSignPassword] = useState("");
  const [signature, setSignature] = useState<string | undefined>();
  const [signError, setSignError] = useState<string | undefined>();
  const [sendState, setSendState] = useState<SendFormState>({ to: "", amount: "", password: "" });
  const [tokenBalances, setTokenBalances] = useState<TokenBalance[] | null>(null);
  const [tokensLoading, setTokensLoading] = useState(false);
  const [tokensError, setTokensError] = useState<string | undefined>();
  const [isTokenModalOpen, setTokenModalOpen] = useState(false);
  const network = state.settings.network;

  const ethBalance = useMemo(() => {
    if (!account.lastSyncedBalanceWei) {
      return "0";
    }
    return formatBalance(account.lastSyncedBalanceWei, 6);
  }, [account.lastSyncedBalanceWei]);

  const defaultTokens = useMemo<TokenMetadata[]>(() => getDefaultTokens(network), [network]);

  async function handleCopyAddress() {
    await copyToClipboard(account.address);
  }

  async function loadTokens() {
    try {
      setTokensLoading(true);
      setTokensError(undefined);
      const balances = await actions.getTokenBalances(account.id, defaultTokens);
      setTokenBalances(balances);
    } catch (error) {
      setTokensError(error instanceof Error ? error.message : String(error));
    } finally {
      setTokensLoading(false);
    }
  }

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSending(true);
    setSendState((prev) => ({ ...prev, status: "", error: undefined }));

    try {
      if (!sendState.to || !sendState.amount || !sendState.password) {
        throw new Error("All fields are required");
      }

      if (!sendState.to.startsWith("0x") || sendState.to.length !== 42) {
        throw new Error("Destination address must be a valid checksum address");
      }

      if (parseEther(sendState.amount) <= 0n) {
        throw new Error("Amount must be greater than zero");
      }

      await actions.sendTransaction({
        accountId: account.id,
        password: sendState.password,
        transaction: {
          to: sendState.to,
          value: sendState.amount,
        },
      });

      setSendState({ to: "", amount: "", password: "", status: "Transaction submitted" });
      await actions.refreshBalance(account.id);
    } catch (error) {
      setSendState((prev) => ({ ...prev, error: error instanceof Error ? error.message : String(error) }));
    } finally {
      setIsSending(false);
    }
  }

  async function handleSign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSigning(true);
    setSignError(undefined);
    try {
      if (!signMessage || !signPassword) {
        throw new Error("Message and password are required");
      }

  const { wallet } = await service.unlockAccount(account.id, signPassword);
      const sig = await wallet.signMessage(signMessage);
      setSignature(sig);
      setSignPassword("");
    } catch (error) {
      setSignError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSigning(false);
    }
  }

  return (
    <div className="account-overview">
      <section className="card">
        <header className="card__header">
          <div>
            <h2>{account.label}</h2>
            <p className="card__subtitle">{shortenAddress(account.address)}</p>
          </div>
          <div className="card__actions">
            <button type="button" className="btn btn--secondary" onClick={handleCopyAddress}>
              Copy address
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => actions.refreshBalance(account.id)}>
              Refresh balance
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => { setTokenModalOpen(true); loadTokens().catch(console.error); }}>
              Tokens
            </button>
          </div>
        </header>
        <div className="balance-display">
          <span className="balance-display__label">ETH Balance</span>
          <span className="balance-display__value">{ethBalance}</span>
        </div>
      </section>

      <section className="card">
        <header className="card__header">
          <div>
            <h3>Send ETH</h3>
            <p className="card__subtitle">Create an EIP-1559 transaction</p>
          </div>
        </header>
        <form className="form" onSubmit={handleSend}>
          <label className="form__field">
            <span>Recipient Address</span>
            <input type="text" placeholder="0x..." value={sendState.to} onChange={(event) => setSendState((prev) => ({ ...prev, to: event.target.value }))} required />
          </label>
          <label className="form__field">
            <span>Amount (ETH)</span>
            <input type="number" min="0" step="0.0001" value={sendState.amount} onChange={(event) => setSendState((prev) => ({ ...prev, amount: event.target.value }))} required />
          </label>
          <label className="form__field">
            <span>Password</span>
            <input type="password" value={sendState.password} onChange={(event) => setSendState((prev) => ({ ...prev, password: event.target.value }))} required />
          </label>
          {sendState.error && <p className="form__error">{sendState.error}</p>}
          {sendState.status && <p className="form__status">{sendState.status}</p>}
          <button type="submit" className="btn btn--primary" disabled={isSending}>
            {isSending ? "Sending…" : "Send"}
          </button>
        </form>
      </section>

      <section className="card">
        <header className="card__header">
          <div>
            <h3>Sign Message</h3>
            <p className="card__subtitle">Personal message signing (EIP-191)</p>
          </div>
        </header>
        <form className="form" onSubmit={handleSign}>
          <label className="form__field">
            <span>Message</span>
            <textarea value={signMessage} rows={4} onChange={(event) => setSignMessage(event.target.value)} required />
          </label>
          <label className="form__field">
            <span>Password</span>
            <input type="password" value={signPassword} onChange={(event) => setSignPassword(event.target.value)} required />
          </label>
          {signError && <p className="form__error">{signError}</p>}
          {signature && (
            <div className="form__output">
              <span>Signature</span>
              <code>{signature}</code>
            </div>
          )}
          <button type="submit" className="btn btn--secondary" disabled={isSigning}>
            {isSigning ? "Signing…" : "Sign message"}
          </button>
        </form>
      </section>

      <Modal open={isTokenModalOpen} onClose={() => setTokenModalOpen(false)} title="Token Balances" width="560px">
        {tokensLoading && <p>Loading token balances…</p>}
        {tokensError && <p className="form__error">{tokensError}</p>}
        {!tokensLoading && tokenBalances && tokenBalances.length === 0 && <p>No tracked tokens for this network.</p>}
        {!tokensLoading && tokenBalances && tokenBalances.length > 0 && (
          <table className="token-table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Balance</th>
              </tr>
            </thead>
            <tbody>
              {tokenBalances.map((tokenBalance) => (
                <tr key={tokenBalance.token.address}>
                  <td>{tokenBalance.token.symbol}</td>
                  <td>{tokenBalance.formatted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Modal>
    </div>
  );
}
