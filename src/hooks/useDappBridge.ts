import { useSyncExternalStore } from "react";
import { dappBridge } from "../extension/dappBridge";

export function useDappRequests() {
  const requests = useSyncExternalStore(
    (listener) => dappBridge.subscribe(listener),
    () => dappBridge.getSnapshot(),
    () => []
  );

  return {
    requests,
    approve: (id: string, value: unknown) => dappBridge.resolveRequest(id, value),
    reject: (id: string, message: string) => dappBridge.rejectRequest(id, message),
  };
}
