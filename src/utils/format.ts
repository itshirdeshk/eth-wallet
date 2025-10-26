import { formatEther, parseEther } from "ethers";

export function shortenAddress(address: string, chars = 4) {
  if (!address) {
    return "";
  }

  return `${address.slice(0, 2 + chars)}…${address.slice(-chars)}`;
}

export function formatBalance(balanceWei: bigint | string, fractionDigits = 4) {
  try {
    const wei = typeof balanceWei === "bigint" ? balanceWei : BigInt(balanceWei);
    const formatted = formatEther(wei);
    const [whole, fraction = ""] = formatted.split(".");
    const trimmedFraction = fraction.slice(0, fractionDigits).replace(/0+$/u, "");
    return trimmedFraction ? `${whole}.${trimmedFraction}` : whole;
  } catch {
    return "0";
  }
}

export function parseEth(input: string) {
  try {
    return parseEther(input);
  } catch {
    return 0n;
  }
}
