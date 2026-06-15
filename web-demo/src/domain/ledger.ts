import type { Booking, LedgerTransaction, WalletState } from "./types";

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

export function holdEscrow(wallet: WalletState, booking: Booking): WalletState {
  return {
    ...wallet,
    available: wallet.available - booking.price,
    escrow: wallet.escrow + booking.price,
    earned: wallet.earned,
    transactions: [
      transaction(`Escrow hold for ${booking.duration} min meeting`, -booking.price, "hold"),
      ...wallet.transactions
    ]
  };
}

export function releaseEscrow(wallet: WalletState, booking: Booking): WalletState {
  const payout = booking.price - booking.fee;

  return {
    ...wallet,
    available: wallet.available,
    escrow: Math.max(0, wallet.escrow - booking.price),
    earned: wallet.earned + payout,
    transactions: [
      transaction("Host payout released", payout, "release"),
      transaction("Platform fee", -booking.fee, "fee"),
      transaction("Reward pending after confirmed meet", booking.reward, "reward", "pending"),
      ...wallet.transactions
    ]
  };
}

export function refundEscrow(wallet: WalletState, booking: Booking): WalletState {
  return {
    ...wallet,
    available: wallet.available + booking.price,
    escrow: Math.max(0, wallet.escrow - booking.price),
    earned: wallet.earned,
    transactions: [
      transaction("Escrow refunded after cancellation", booking.price, "refund"),
      ...wallet.transactions
    ]
  };
}

export function refundRejectedEscrow(wallet: WalletState, booking: Booking): WalletState {
  return {
    ...wallet,
    available: wallet.available + booking.price,
    escrow: Math.max(0, wallet.escrow - booking.price),
    earned: wallet.earned,
    transactions: [
      transaction("Escrow refunded after host rejected request", booking.price, "refund"),
      ...wallet.transactions
    ]
  };
}

export function freezeEscrow(wallet: WalletState, booking: Booking): WalletState {
  return {
    ...wallet,
    transactions: [
      transaction(`Escrow frozen for booking ${booking.id.slice(0, 8)}`, 0, "admin", "frozen"),
      ...wallet.transactions
    ]
  };
}

export function freezeNoShowEscrow(wallet: WalletState, booking: Booking): WalletState {
  return {
    ...wallet,
    transactions: [
      transaction(`No-show timeout review for ${booking.slot}`, 0, "admin", "frozen"),
      ...wallet.transactions
    ]
  };
}
