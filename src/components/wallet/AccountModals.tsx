import { useState } from "react";
import { Modal } from "../common/Modal";
import { useWallet } from "../../hooks/useWallet";

interface BaseModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateHdWalletModal({ open, onClose }: BaseModalProps) {
  const { actions } = useWallet();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [label, setLabel] = useState("");
  const [words, setWords] = useState<12 | 24>(12);
  const [persistMnemonic, setPersistMnemonic] = useState(false);
  const [mnemonic, setMnemonic] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setPassword("");
    setConfirmPassword("");
    setLabel("");
    setPersistMnemonic(false);
    setMnemonic(null);
    setStatus(undefined);
    setError(undefined);
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setStatus(undefined);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 10) {
      setError("Password should be at least 10 characters");
      return;
    }

    setIsSubmitting(true);
    try {
  const result = await actions.createHdAccount({ password, label, persistMnemonic, mnemonic: undefined, wordCount: words });
      setMnemonic(result.mnemonic);
      setStatus("Account created. Store the mnemonic safely.");
      if (!persistMnemonic) {
        setStatus((prev) => `${prev ?? ""} Mnemonic is only shown once.`);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Create HD Wallet">
      <form className="form" onSubmit={handleSubmit}>
        <label className="form__field">
          <span>Account label (optional)</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Account name" />
        </label>
        <label className="form__field">
          <span>Word count</span>
          <select value={words} onChange={(event) => setWords(Number(event.target.value) as 12 | 24)}>
            <option value={12}>12 words</option>
            <option value={24}>24 words</option>
          </select>
        </label>
        <label className="form__field">
          <span>Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <label className="form__field">
          <span>Confirm password</span>
          <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
        </label>
        <label className="form__checkbox">
          <input type="checkbox" checked={persistMnemonic} onChange={(event) => setPersistMnemonic(event.target.checked)} />
          <span>Store encrypted mnemonic locally (requires password to decrypt)</span>
        </label>
        {error && <p className="form__error">{error}</p>}
        {status && <p className="form__status">{status}</p>}
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create account"}
        </button>
        {mnemonic && (
          <div className="mnemonic-display">
            <p>Write down your recovery phrase:</p>
            <code>{mnemonic}</code>
          </div>
        )}
      </form>
    </Modal>
  );
}

export function ImportMnemonicModal({ open, onClose }: BaseModalProps) {
  const { actions } = useWallet();
  const [mnemonic, setMnemonic] = useState("");
  const [label, setLabel] = useState("");
  const [password, setPassword] = useState("");
  const [persistMnemonic, setPersistMnemonic] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setMnemonic("");
    setLabel("");
    setPassword("");
    setPersistMnemonic(false);
    setError(undefined);
    setStatus(undefined);
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setStatus(undefined);
    setIsSubmitting(true);

    try {
      const result = await actions.createHdAccount({ password, label, persistMnemonic, mnemonic });
      setStatus(`Account imported: ${result.account.label}`);
      setMnemonic("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Import from Mnemonic">
      <form className="form" onSubmit={handleSubmit}>
        <label className="form__field">
          <span>Mnemonic phrase</span>
          <textarea value={mnemonic} rows={3} onChange={(event) => setMnemonic(event.target.value)} placeholder="twelve words separated by spaces" required />
        </label>
        <label className="form__field">
          <span>Account label</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Account label" />
        </label>
        <label className="form__field">
          <span>Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <label className="form__checkbox">
          <input type="checkbox" checked={persistMnemonic} onChange={(event) => setPersistMnemonic(event.target.checked)} />
          <span>Store encrypted mnemonic locally</span>
        </label>
        {error && <p className="form__error">{error}</p>}
        {status && <p className="form__status">{status}</p>}
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? "Importing…" : "Import mnemonic"}
        </button>
      </form>
    </Modal>
  );
}

export function ImportPrivateKeyModal({ open, onClose }: BaseModalProps) {
  const { actions } = useWallet();
  const [privateKey, setPrivateKey] = useState("");
  const [password, setPassword] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setPrivateKey("");
    setPassword("");
    setLabel("");
    setError(undefined);
    setStatus(undefined);
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setStatus(undefined);

    if (!privateKey.startsWith("0x")) {
      setError("Private key must start with 0x");
      return;
    }

    setIsSubmitting(true);
    try {
      const account = await actions.createFromPrivateKey({ privateKey, password, label });
      setStatus(`Account imported: ${account.label}`);
      setPrivateKey("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Import Private Key">
      <form className="form" onSubmit={handleSubmit}>
        <label className="form__field">
          <span>Private key</span>
          <textarea value={privateKey} rows={2} onChange={(event) => setPrivateKey(event.target.value.trim())} placeholder="0x..." required />
        </label>
        <label className="form__field">
          <span>Account label</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Account label" />
        </label>
        <label className="form__field">
          <span>Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && <p className="form__error">{error}</p>}
        {status && <p className="form__status">{status}</p>}
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? "Importing…" : "Import private key"}
        </button>
      </form>
    </Modal>
  );
}

export function ImportKeystoreModal({ open, onClose }: BaseModalProps) {
  const { actions } = useWallet();
  const [keystore, setKeystore] = useState("");
  const [label, setLabel] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setKeystore("");
    setLabel("");
    setPassword("");
    setError(undefined);
    setStatus(undefined);
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setStatus(undefined);
    setIsSubmitting(true);

    try {
      const account = await actions.importFromKeystore({ keystoreJson: keystore, password, label });
      setStatus(`Account imported: ${account.label}`);
      setKeystore("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title="Import Keystore JSON">
      <form className="form" onSubmit={handleSubmit}>
        <label className="form__field">
          <span>Keystore JSON</span>
          <textarea
            value={keystore}
            rows={6}
            onChange={(event) => setKeystore(event.target.value)}
            placeholder={'{ "version": 3, ... }'}
            required
          />
        </label>
        <label className="form__field">
          <span>Account label</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Account label" />
        </label>
        <label className="form__field">
          <span>Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && <p className="form__error">{error}</p>}
        {status && <p className="form__status">{status}</p>}
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? "Importing…" : "Import keystore"}
        </button>
      </form>
    </Modal>
  );
}
