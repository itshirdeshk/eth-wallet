import * as bip39 from "bip39";
import { HDNodeWallet, Wallet } from "ethers";

const DEFAULT_PATH_PREFIX = "m/44'/60'/0'/0";

export function generateMnemonic(words: 12 | 24 = 12) {
    const strength = words === 12 ? 128 : 256;
    return bip39.generateMnemonic(strength);
}

export function isValidMnemonic(mnemonic: string) {
    return bip39.validateMnemonic(mnemonic);
}

export function deriveFromMnemonic(mnemonic: string, index = 0, pathPrefix = DEFAULT_PATH_PREFIX) {
    if (!isValidMnemonic(mnemonic)) {
        throw new Error("Invalid mnemonic phrase");
    }

    const path = `${pathPrefix}/${index}`;
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const hdNode = HDNodeWallet.fromSeed(seed).derivePath(path);

    return { hdNode, path };
}

export function deriveMultiple(mnemonic: string, startIndex: number, count: number, pathPrefix = DEFAULT_PATH_PREFIX) {
    return Array.from({ length: count }, (_, offset) => {
        const index = startIndex + offset;
        return deriveFromMnemonic(mnemonic, index, pathPrefix);
    });
}

export function deriveWallet(mnemonic: string, index = 0, pathPrefix = DEFAULT_PATH_PREFIX) {
    return deriveFromMnemonic(mnemonic, index, pathPrefix).hdNode;
}

export function walletFromPrivateKey(privateKey: string) {
    return new Wallet(privateKey);
}

export function mnemonicToEntropy(mnemonic: string) {
    if (!isValidMnemonic(mnemonic)) {
        throw new Error("Invalid mnemonic phrase");
    }

    return bip39.mnemonicToEntropy(mnemonic);
}

export const DERIVATION_PATH_PREFIX = DEFAULT_PATH_PREFIX;