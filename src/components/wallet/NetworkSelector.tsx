import { useState } from "react";
import type { SupportedNetwork } from "../../utils/constants";
import { NETWORKS } from "../../utils/constants";
import { useWallet } from "../../hooks/useWallet";

export function NetworkSelector() {
  const { state, actions } = useWallet();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const network = event.target.value as SupportedNetwork;
    setPending(true);
    setError(undefined);
    try {
      await actions.setNetwork(network);
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : String(changeError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="network-selector">
      <label>
        <span>Network</span>
        <select value={state.settings.network} onChange={handleChange} disabled={pending}>
          {Object.entries(NETWORKS).map(([key, network]) => (
            <option key={key} value={key}>
              {network.name}
            </option>
          ))}
        </select>
      </label>
      {pending && <span className="network-selector__status">Switching…</span>}
      {error && <span className="form__error">{error}</span>}
    </div>
  );
}
