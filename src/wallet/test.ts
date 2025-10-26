import { formatEther } from "ethers";
import { deriveWallet, generateMnemonic } from "./hdwallet";
import { encryptWallet, decryptWallet } from "./keystore";
import { getNetworkInfo, providerManager } from "./provider";

/**
 * Manual smoke-test helper to verify the wallet primitives remain functional.
 */
export async function runWalletSmokeTest() {
    const mnemonic = generateMnemonic();
    const wallet0 = deriveWallet(mnemonic, 0);

    const password = "StrongPassword!234";
    const keystoreJson = await encryptWallet(wallet0, password);
    const restoredWallet = await decryptWallet(keystoreJson, password);

    const provider = providerManager.currentProvider;
    const [network, balance] = await Promise.all([
        getNetworkInfo(),
        provider.getBalance(restoredWallet.address),
    ]);

    return {
        mnemonic,
        address: restoredWallet.address,
        network: { name: network.name, chainId: Number(network.chainId) },
        balance: formatEther(balance),
    };
}
