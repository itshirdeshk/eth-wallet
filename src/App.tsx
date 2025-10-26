import "./App.css";
import { WalletProvider } from "./state/walletStore";
import { WalletShell } from "./components/WalletShell";

function App() {
  return (
    <WalletProvider>
      <WalletShell />
    </WalletProvider>
  );
}

export default App;
