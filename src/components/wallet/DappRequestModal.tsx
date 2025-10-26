import { useMemo, useState } from "react";
import { formatEther } from "ethers";
import { useDappRequests } from "../../hooks/useDappBridge";
import { useWallet } from "../../hooks/useWallet";
import type { WalletAccount } from "../../wallet/types";
import { Modal } from "../common/Modal";

function hexToBigInt(hex?: string | null) {
  if (!hex) {
    return undefined;
  }
  return BigInt(hex);
}

interface TransactionParams {
  from?: string;
  to?: string;
  value?: string;
  gas?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  data?: string;
}

function normalizeTransaction(params: TransactionParams, account: WalletAccount) {
  const valueWei = hexToBigInt(params.value) ?? 0n;
  return {
    accountId: account.id,
    to: params.to ?? "",
    valueEth: formatEther(valueWei),
    gasLimit: hexToBigInt(params.gas)?.toString(),
    maxFeePerGas: hexToBigInt(params.maxFeePerGas)?.toString(),
    maxPriorityFeePerGas: hexToBigInt(params.maxPriorityFeePerGas)?.toString(),
    data: params.data,
  };
}

export function DappRequestModal() {
  const { requests, approve, reject } = useDappRequests();
  const currentRequest = requests[0];
  const { state, service, selectedAccount } = useWallet();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [isProcessing, setIsProcessing] = useState(false);

  const account = useMemo(() => {
    if (!selectedAccount) {
      return state.accounts[0];
    }
    return selectedAccount;
  }, [selectedAccount, state.accounts]);

  if (!currentRequest || !account) {
    return null;
  }

  async function handleReject() {
    reject(currentRequest.id, "User rejected the request");
    setPassword("");
    setError(undefined);
  }

  async function handleApprove() {
    setIsProcessing(true);
    setError(undefined);
    try {
      switch (currentRequest.method) {
        case "eth_requestAccounts": {
          approve(currentRequest.id, state.accounts.map((item) => item.address));
          break;
        }
        case "eth_sendTransaction": {
          if (!password) {
            throw new Error("Password required to sign transaction");
          }
          const txParams = (currentRequest.params[0] ?? {}) as TransactionParams;
          const tx = normalizeTransaction(txParams, account);
          const { response } = await service.sendTransaction({
            accountId: tx.accountId,
            password,
            transaction: {
              to: tx.to,
              value: tx.valueEth,
              gasLimit: tx.gasLimit,
              maxFeePerGas: tx.maxFeePerGas,
              maxPriorityFeePerGas: tx.maxPriorityFeePerGas,
              data: tx.data,
            },
          });
          approve(currentRequest.id, response.hash);
          break;
        }
        case "personal_sign":
        case "eth_sign": {
          if (!password) {
            throw new Error("Password required to sign message");
          }
          const message = (currentRequest.method === "personal_sign" ? currentRequest.params[0] : currentRequest.params[1]) as string;
          const { wallet } = await service.unlockAccount(account.id, password);
          const signature = await wallet.signMessage(message);
          approve(currentRequest.id, signature);
          break;
        }
        case "eth_signTypedData_v4": {
          if (!password) {
            throw new Error("Password required to sign typed data");
          }
          const [, typedDataJson] = currentRequest.params as [string, string];
          const { wallet } = await service.unlockAccount(account.id, password);
          const parsed = JSON.parse(typedDataJson) as { domain: unknown; types: Record<string, unknown>; message: unknown };
          const signature = await wallet.signTypedData(parsed.domain as any, parsed.types as any, parsed.message as any);
          approve(currentRequest.id, signature);
          break;
        }
        default:
          throw new Error(`Unsupported request method: ${currentRequest.method}`);
      }
      setPassword("");
    } catch (approvalError) {
      setError(approvalError instanceof Error ? approvalError.message : String(approvalError));
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <Modal open title={`dApp Request – ${currentRequest.method}`} onClose={handleReject} width="520px">
      <div className="dapp-request">
        {currentRequest.origin && <p className="dapp-request__origin">Origin: {currentRequest.origin}</p>}
        {currentRequest.method === "eth_requestAccounts" && <p>{currentRequest.origin ?? "A dApp"} is requesting permission to view your addresses.</p>}
        {currentRequest.method === "eth_sendTransaction" && <TransactionSummary params={currentRequest.params[0] as TransactionParams} />}
        {(currentRequest.method === "personal_sign" || currentRequest.method === "eth_sign") && (
          <MessageSummary message={(currentRequest.method === "personal_sign" ? currentRequest.params[0] : currentRequest.params[1]) as string} />
        )}
        {currentRequest.method === "eth_signTypedData_v4" && <TypedDataSummary data={currentRequest.params[1] as string} />}

        {currentRequest.method !== "eth_requestAccounts" && (
          <label className="form__field">
            <span>Wallet password</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
        )}
        {error && <p className="form__error">{error}</p>}
        <div className="dapp-request__actions">
          <button type="button" className="btn btn--secondary" onClick={handleReject} disabled={isProcessing}>
            Reject
          </button>
          <button type="button" className="btn btn--primary" onClick={handleApprove} disabled={isProcessing}>
            {isProcessing ? "Processing…" : "Approve"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function TransactionSummary({ params }: { params: TransactionParams }) {
  return (
    <div className="dapp-transaction">
      <p>This dApp wants to send a transaction using your wallet.</p>
      <ul>
        <li>
          <strong>To:</strong> {params.to ?? "-"}
        </li>
        <li>
          <strong>Value:</strong> {params.value ? `${formatEther(BigInt(params.value))} ETH` : "0"}
        </li>
        {params.maxFeePerGas && (
          <li>
            <strong>Max fee per gas:</strong> {formatEther(hexToBigInt(params.maxFeePerGas) ?? 0n)} ETH
          </li>
        )}
        {params.maxPriorityFeePerGas && (
          <li>
            <strong>Priority fee:</strong> {formatEther(hexToBigInt(params.maxPriorityFeePerGas) ?? 0n)} ETH
          </li>
        )}
        {params.data && (
          <li>
            <strong>Data:</strong> <code>{params.data}</code>
          </li>
        )}
      </ul>
    </div>
  );
}

function MessageSummary({ message }: { message: string }) {
  return (
    <div className="dapp-message">
      <p>Message to sign:</p>
      <code>{message}</code>
    </div>
  );
}

function TypedDataSummary({ data }: { data: string }) {
  return (
    <div className="dapp-message">
      <p>Typed data JSON:</p>
      <code>{data}</code>
    </div>
  );
}
