import { Contract, formatUnits, getAddress } from "ethers";
import { DEFAULT_NETWORK, type SupportedNetwork } from "../utils/constants";
import { providerManager } from "./provider";
import type { TokenBalance, TokenMetadata } from "./types";

const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)"
];

const ERC721_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function balanceOf(address owner) view returns (uint256)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "function approve(address to, uint256 tokenId)",
  "function transferFrom(address from, address to, uint256 tokenId)"
];

export async function fetchTokenMetadata(token: TokenMetadata) {
  const provider = providerManager.currentProvider;
  if (token.type === "erc20") {
    const contract = new Contract(token.address, ERC20_ABI, provider);
    const [name, symbol, decimals] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.decimals(),
    ]);
    return { ...token, name, symbol, decimals: Number(decimals) } satisfies TokenMetadata;
  }

  const contract = new Contract(token.address, ERC721_ABI, provider);
  const [name, symbol] = await Promise.all([contract.name(), contract.symbol()]);
  return { ...token, name, symbol } satisfies TokenMetadata;
}

export async function fetchTokenBalance(account: string, token: TokenMetadata): Promise<TokenBalance> {
  const provider = providerManager.currentProvider;

  if (token.type === "erc20") {
    const contract = new Contract(token.address, ERC20_ABI, provider);
    const raw = await contract.balanceOf(account);
    const formatted = formatUnits(raw, token.decimals);
    return { token, raw: raw.toString(), formatted };
  }

  if (token.type === "erc721") {
    const contract = new Contract(token.address, ERC721_ABI, provider);
    const raw = await contract.balanceOf(account);
    return { token, raw: raw.toString(), formatted: raw.toString() };
  }

  throw new Error("Unsupported token type");
}

export async function prepareTokenTransfer(account: string, token: TokenMetadata, to: string, amountOrTokenId: string) {
  const provider = providerManager.currentProvider;
  const contract = new Contract(token.address, token.type === "erc20" ? ERC20_ABI : ERC721_ABI, provider);

  if (token.type === "erc20") {
    const amount = BigInt(amountOrTokenId);
    return contract.interface.encodeFunctionData("transfer", [to, amount]);
  }

  return contract.interface.encodeFunctionData("transferFrom", [account, to, BigInt(amountOrTokenId)]);
}

const checksum = (value: string) => getAddress(value.toLowerCase());

export const DEFAULT_TOKEN_LIST: Record<SupportedNetwork, TokenMetadata[]> = {
  mainnet: [
    { address: checksum("0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2"), symbol: "WETH", decimals: 18, name: "Wrapped Ether", chainId: 1, type: "erc20" },
    { address: checksum("0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"), symbol: "USDC", decimals: 6, name: "USD Coin", chainId: 1, type: "erc20" },
  ],
  sepolia: [
    { address: checksum("0xdd13e55209fd76afe204dbda4007c227904f0a81"), symbol: "WETH", decimals: 18, name: "Wrapped Ether", chainId: 11155111, type: "erc20" },
  ],
  baseSepolia: [
    { address: checksum("0x4200000000000000000000000000000000000006"), symbol: "WETH", decimals: 18, name: "Wrapped Ether", chainId: 84532, type: "erc20" },
  ],
};

export function getDefaultTokens(network: SupportedNetwork = DEFAULT_NETWORK) {
  return DEFAULT_TOKEN_LIST[network] ?? [];
}
