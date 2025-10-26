import type { TransactionRecord } from "../../wallet/types";
import { shortenAddress } from "../../utils/format";

interface TransactionHistoryProps {
  transactions: TransactionRecord[];
  address?: string;
}

export function TransactionHistory({ transactions, address }: TransactionHistoryProps) {
  if (!transactions.length) {
    return (
      <section className="card">
        <header className="card__header">
          <h3>Recent Transactions</h3>
        </header>
        <p>No transactions yet.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <header className="card__header">
        <h3>Recent Transactions</h3>
      </header>
      <table className="transaction-table">
        <thead>
          <tr>
            <th>Hash</th>
            <th>Direction</th>
            <th>Value (ETH)</th>
            <th>Status</th>
            <th>Explorer</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const direction = address ? (tx.from.toLowerCase() === address.toLowerCase() ? "Sent" : "Received") : "-";
            return (
              <tr key={tx.hash}>
                <td><code>{shortenAddress(tx.hash, 6)}</code></td>
                <td>{direction}</td>
                <td>{Number.parseFloat(tx.value).toLocaleString(undefined, { maximumFractionDigits: 6 })}</td>
                <td className={`transaction-status transaction-status--${tx.status}`}>{tx.status}</td>
                <td>{tx.explorerUrl ? (<a href={tx.explorerUrl} target="_blank" rel="noreferrer">View</a>) : "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
