import type { TypedDataDomain, TypedDataField } from "ethers";
import { Wallet } from "ethers";
import { providerManager } from "./provider";

export async function signMessage(wallet: Wallet, message: string) {
  return wallet.signMessage(message);
}

export async function signTypedData(wallet: Wallet, domain: TypedDataDomain, types: Record<string, Array<TypedDataField>>, value: Record<string, unknown>) {
  return wallet.signTypedData(domain, types, value);
}

export async function connectWallet(wallet: Wallet) {
  const provider = providerManager.currentProvider;
  return wallet.connect(provider);
}
