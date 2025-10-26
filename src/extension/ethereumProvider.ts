import { walletService } from "../services/walletService";
import { dappBridge, type DappRequestMethod } from "./dappBridge";

export type EthereumEvent = "accountsChanged" | "chainChanged";

type Listener = (...args: unknown[]) => void;

const listeners = new Map<EthereumEvent, Set<Listener>>();

function emit(event: EthereumEvent, ...args: unknown[]) {
  const eventListeners = listeners.get(event);
  if (!eventListeners) {
    return;
  }
  eventListeners.forEach((listener) => {
    try {
      listener(...args);
    } catch (error) {
      console.error("Ethereum event listener error", error);
    }
  });
}

function hexChainId(chainId: number | bigint) {
  const numeric = typeof chainId === "bigint" ? Number(chainId) : chainId;
  return `0x${numeric.toString(16)}`;
}

class EmbeddedEthereumProvider {
  isMetaMask = false;

  async request({ method, params = [] }: { method: string; params?: unknown[] }) {
    switch (method) {
      case "eth_chainId": {
        const network = await walletService.currentProvider.getNetwork();
        return hexChainId(network.chainId);
      }
      case "eth_accounts": {
        return walletService.snapshot().accounts.map((account) => account.address);
      }
      case "eth_requestAccounts": {
        return dappBridge.createRequest("eth_requestAccounts", params, window.location.origin);
      }
      case "eth_sendTransaction": {
        return dappBridge.createRequest("eth_sendTransaction", params, window.location.origin);
      }
      case "personal_sign":
      case "eth_sign":
      case "eth_signTypedData_v4": {
        return dappBridge.createRequest(method as DappRequestMethod, params, window.location.origin);
      }
      default:
        throw new Error(`Unsupported Ethereum RPC method: ${method}`);
    }
  }

  on(event: EthereumEvent, listener: Listener) {
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event)?.add(listener);
  }

  removeListener(event: EthereumEvent, listener: Listener) {
    listeners.get(event)?.delete(listener);
  }

  removeAllListeners(event?: EthereumEvent) {
    if (event) {
      listeners.get(event)?.clear();
      return;
    }

    listeners.forEach((set) => set.clear());
  }
}

export const embeddedEthereumProvider = new EmbeddedEthereumProvider();

export function notifyAccountsChanged(addresses: string[]) {
  emit("accountsChanged", addresses);
}

export function notifyChainChanged(chainId: number | bigint) {
  emit("chainChanged", hexChainId(chainId));
}

export function installEthereumProvider() {
  if (typeof window === "undefined") {
    return;
  }

  if ((window as typeof window & { ethereum?: unknown }).ethereum) {
    console.warn("window.ethereum already defined; skipping injection");
    return;
  }

  Object.defineProperty(window, "ethereum", {
    value: embeddedEthereumProvider,
    configurable: false,
    enumerable: false,
    writable: false,
  });
}
