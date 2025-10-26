import { useMemo } from "react";
import type { WalletAccount } from "../../wallet/types";
import { Modal } from "../common/Modal";

interface ExportAccountModalProps {
  account?: WalletAccount;
  open: boolean;
  onClose: () => void;
}

export function ExportAccountModal({ account, open, onClose }: ExportAccountModalProps) {
  const keystore = useMemo(() => account?.encryptedKeystore ?? "", [account]);

  return (
    <Modal open={open} onClose={onClose} title={`Export Keystore${account ? ` – ${account.label}` : ""}`} width="640px">
      {account ? (
        <div className="export-keystore">
          <p>Store this encrypted keystore JSON securely. You will need your password to decrypt it.</p>
          <textarea readOnly value={keystore} rows={12} />
        </div>
      ) : (
        <p>Select an account to export.</p>
      )}
    </Modal>
  );
}
