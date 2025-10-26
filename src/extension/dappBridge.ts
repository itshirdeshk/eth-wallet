interface BridgeListener {
  (): void;
}

export type DappRequestMethod =
  | "eth_requestAccounts"
  | "eth_sendTransaction"
  | "personal_sign"
  | "eth_sign"
  | "eth_signTypedData_v4";

export interface DappRequestInfo {
  id: string;
  method: DappRequestMethod;
  params: unknown[];
  origin?: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
}

interface RequestEntry extends DappRequestInfo {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

function randomId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `dapp-${Math.random().toString(36).slice(2, 10)}`;
}

export class DappBridge {
  private listeners = new Set<BridgeListener>();

  private requests = new Map<string, RequestEntry>();

  private snapshot: DappRequestInfo[] = [];

  private rebuildSnapshot() {
    this.snapshot = Array.from(this.requests.values()).map(({ resolve: _resolve, reject: _reject, ...info }) => info);
  }

  subscribe(listener: BridgeListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }

  getSnapshot() {
    return this.snapshot;
  }

  listRequests(): DappRequestInfo[] {
    return [...this.snapshot];
  }

  createRequest<T = unknown>(method: DappRequestMethod, params: unknown[], origin?: string) {
    return new Promise<T>((resolve, reject) => {
      const id = randomId();
      const entry: RequestEntry = {
        id,
        method,
        params,
        origin,
        createdAt: new Date().toISOString(),
        status: "pending",
        resolve: (value) => {
          this.requests.delete(id);
          this.rebuildSnapshot();
          resolve(value as T);
          this.emit();
        },
        reject: (error) => {
          this.requests.delete(id);
          this.rebuildSnapshot();
          reject(error);
          this.emit();
        },
      };

      this.requests.set(id, entry);
      this.rebuildSnapshot();
      this.emit();
    });
  }

  resolveRequest(id: string, value: unknown) {
    const entry = this.requests.get(id);
    if (!entry) {
      throw new Error("Unknown dApp request");
    }

    entry.status = "approved";
    entry.resolve(value);
  }

  rejectRequest(id: string, message: string) {
    const entry = this.requests.get(id);
    if (!entry) {
      throw new Error("Unknown dApp request");
    }

    entry.status = "rejected";
    entry.reject(new Error(message));
  }

  clear() {
    this.requests.clear();
    this.rebuildSnapshot();
    this.emit();
  }
}

export const dappBridge = new DappBridge();
