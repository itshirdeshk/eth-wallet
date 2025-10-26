import { HDNodeWallet, Wallet } from "ethers";

function toWallet(walletOrHd: Wallet | HDNodeWallet) {
    if (walletOrHd instanceof Wallet) {
        return walletOrHd;
    }

    return new Wallet(walletOrHd.privateKey);
}

export async function encryptWallet(walletOrHd: Wallet | HDNodeWallet, password: string) {
    const wallet = toWallet(walletOrHd);
    return wallet.encrypt(password);
}

export async function decryptWallet(encryptedJson: string, password: string) {
    const wallet = await Wallet.fromEncryptedJson(encryptedJson, password);
    return new Wallet(wallet.privateKey);
}