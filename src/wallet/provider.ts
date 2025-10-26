import { JsonRpcProvider, type Network } from "ethers";
import { DEFAULT_NETWORK, NETWORKS, type SupportedNetwork } from "../utils/constants";
import { createLogger } from "../utils/logger";

const logger = createLogger({ namespace: "provider" });

type NetworkListener = (network: Network) => void;

export interface ProviderConfig {
  network: SupportedNetwork;
  rpcUrls?: string[];
}

function createJsonRpcProvider(url: string, networkKey: SupportedNetwork) {
  const networkInfo = NETWORKS[networkKey];
  return new JsonRpcProvider(url, {
    chainId: networkInfo.chainId,
    name: networkInfo.name,
  });
}

function buildProvider(networkKey: SupportedNetwork, rpcUrls?: string[]) {
  const networkInfo = NETWORKS[networkKey];
  const urls = rpcUrls?.length ? rpcUrls : networkInfo.rpcUrls;
  const primaryUrl = urls[0];
  const provider = createJsonRpcProvider(primaryUrl, networkKey);
  logger.info("Initialized JsonRpcProvider", networkInfo.name, primaryUrl);
  return provider;
}

export class ProviderManager {
  private networkKey: SupportedNetwork;

  private provider: JsonRpcProvider;

  private listeners: Set<NetworkListener> = new Set();

  private customRpcUrls?: string[];

  private lastEmittedChainId?: bigint;

  constructor(config?: Partial<ProviderConfig>) {
    this.networkKey = config?.network ?? DEFAULT_NETWORK;
    this.customRpcUrls = config?.rpcUrls;
    this.provider = buildProvider(this.networkKey, this.customRpcUrls);
  }

  get currentNetworkKey() {
    return this.networkKey;
  }

  get currentProvider() {
    return this.provider;
  }

  onNetworkChanged(listener: NetworkListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private async emitNetworkChanged() {
    try {
      const network = await this.provider.getNetwork();
      if (this.lastEmittedChainId === network.chainId) {
        return;
      }
      this.lastEmittedChainId = network.chainId;
      this.listeners.forEach((listener) => listener(network));
    } catch (error) {
      logger.warn("Failed to emit network change", error);
    }
  }

  async getNetworkInfo() {
    return this.provider.getNetwork();
  }

  async setNetwork(network: SupportedNetwork, rpcUrls?: string[]) {
    const urlsKey = rpcUrls?.join() ?? this.customRpcUrls?.join() ?? "";
    const currentUrlsKey = this.customRpcUrls?.join() ?? "";
    if (this.networkKey === network && urlsKey === currentUrlsKey) {
      return this.getNetworkInfo();
    }

    logger.info("Switching network", { from: this.networkKey, to: network, urls: rpcUrls });
    this.networkKey = network;
    this.customRpcUrls = rpcUrls;
    this.provider = buildProvider(network, rpcUrls);
    this.lastEmittedChainId = undefined;
    await this.emitNetworkChanged();
    return this.provider.getNetwork();
  }
}

export const providerManager = new ProviderManager();

export async function getNetworkInfo() {
  return providerManager.getNetworkInfo();
}
