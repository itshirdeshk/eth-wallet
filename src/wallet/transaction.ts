import { type FeeData, type TransactionRequest, Wallet, parseEther } from "ethers";
import { createLogger } from "../utils/logger";
import { providerManager } from "./provider";
import type { PreparedTransaction, SendTransactionInput } from "./types";

const logger = createLogger({ namespace: "transaction" });

function normalizeBigNumberish(value?: string) {
  return value ? BigInt(value) : undefined;
}

async function buildTransactionRequest(wallet: Wallet, input: SendTransactionInput) {
  const provider = providerManager.currentProvider;
  const connectedWallet = wallet.connect(provider);

  const network = await provider.getNetwork();
  const feeData = await provider.getFeeData();

  const tx: TransactionRequest = {
    type: 2,
    chainId: Number(network.chainId),
    to: input.to,
    value: parseEther(input.value),
    data: input.data,
    nonce: input.nonce ?? (await provider.getTransactionCount(wallet.address, "pending")),
    maxFeePerGas: normalizeBigNumberish(input.maxFeePerGas) ?? feeData.maxFeePerGas ?? undefined,
    maxPriorityFeePerGas: normalizeBigNumberish(input.maxPriorityFeePerGas) ?? feeData.maxPriorityFeePerGas ?? undefined,
  };

  const gasEstimate = input.gasLimit ? BigInt(input.gasLimit) : await connectedWallet.estimateGas(tx);
  tx.gasLimit = gasEstimate;

  return {
    request: tx,
    feeData,
    gasEstimate,
    chainId: Number(network.chainId),
  };
}

export async function prepareTransaction(wallet: Wallet, input: SendTransactionInput): Promise<PreparedTransaction> {
  const prepared = await buildTransactionRequest(wallet, input);
  logger.info("Prepared transaction", {
    to: input.to,
    value: input.value,
    chainId: prepared.chainId,
    gasEstimate: prepared.gasEstimate.toString(),
    maxFeePerGas: prepared.request.maxFeePerGas?.toString(),
    maxPriorityFeePerGas: prepared.request.maxPriorityFeePerGas?.toString(),
  });
  return prepared;
}

export async function sendTransaction(wallet: Wallet, input: SendTransactionInput) {
  const { request } = await buildTransactionRequest(wallet, input);
  const provider = providerManager.currentProvider;
  const connectedWallet = wallet.connect(provider);

  logger.info("Sending transaction", { to: input.to, value: input.value });
  const response = await connectedWallet.sendTransaction(request);
  logger.info("Transaction submitted", response.hash);

  const receipt = await response.wait();
  logger.info("Transaction confirmed", { hash: response.hash, blockNumber: receipt?.blockNumber });

  return { response, receipt };
}

export async function fetchFeeData(): Promise<FeeData> {
  const provider = providerManager.currentProvider;
  return provider.getFeeData();
}
