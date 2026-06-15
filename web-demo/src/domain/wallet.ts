import type { LedgerTransaction, WalletNetwork, WalletState } from "./types";

export const REQUIRED_NETWORK: WalletNetwork = "BNB Smart Chain";

const DEMO_ADDRESS = "0x7A41...TIME";

const transaction = (
  label: string,
  amount: number,
  type: LedgerTransaction["type"],
  status: LedgerTransaction["status"] = "posted"
): LedgerTransaction => ({
  id: crypto.randomUUID(),
  label,
  amount,
  type,
  status
});

export function connectWallet(wallet: WalletState): WalletState {
  return {
    ...wallet,
    connected: true,
    address: wallet.address ?? DEMO_ADDRESS
  };
}

export function disconnectWallet(wallet: WalletState): WalletState {
  return {
    ...wallet,
    connected: false,
    address: null
  };
}

export function switchNetwork(wallet: WalletState, network: WalletNetwork = REQUIRED_NETWORK): WalletState {
  return {
    ...wallet,
    network
  };
}

export function topUpTime(wallet: WalletState, amount = 20): WalletState {
  return {
    ...wallet,
    available: wallet.available + amount,
    transactions: [transaction("TIME top-up", amount, "topup"), ...wallet.transactions]
  };
}

export function canHoldEscrow(wallet: WalletState, price: number) {
  return wallet.connected && wallet.network === REQUIRED_NETWORK && wallet.available >= price;
}
