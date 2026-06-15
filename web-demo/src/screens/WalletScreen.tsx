import type { WalletNetwork, WalletState } from "../domain/types";
import { REQUIRED_NETWORK } from "../domain/wallet";

type Props = {
  wallet: WalletState;
  onConnect: () => void;
  onDisconnect: () => void;
  onSwitchNetwork: (network: WalletNetwork) => void;
  onTopUp: () => void;
};

const networks: WalletNetwork[] = ["BNB Smart Chain", "Ethereum"];

export function WalletScreen({ wallet, onConnect, onDisconnect, onSwitchNetwork, onTopUp }: Props) {
  const ready = wallet.connected && wallet.network === REQUIRED_NETWORK;

  return (
    <section className="screen">
      <p className="eyebrow">Wallet</p>
      <h2>TIME balance</h2>
      <div className={ready ? "payment-card ready" : "payment-card blocked"}>
        <span>Payment readiness</span>
        <strong>{ready ? "Wallet connected" : wallet.connected ? `Switch to ${REQUIRED_NETWORK}` : "Wallet disconnected"}</strong>
        <small>{wallet.connected ? `${wallet.address} · ${wallet.network}` : "Connect a wallet before holding TIME in escrow."}</small>
        <div className="network-switch" aria-label="Network selector">
          {networks.map((network) => (
            <button
              key={network}
              className={wallet.network === network ? "active" : ""}
              type="button"
              onClick={() => onSwitchNetwork(network)}
            >
              {network}
            </button>
          ))}
        </div>
        <div className="wallet-actions">
          <button className="primary-button compact-action" type="button" onClick={wallet.connected ? onDisconnect : onConnect}>
            {wallet.connected ? "Disconnect wallet" : "Connect wallet"}
          </button>
          <button className="ghost-button stretch compact-action" type="button" onClick={onTopUp}>
            Top up 20 TIME
          </button>
        </div>
      </div>
      <div className="balance-grid">
        <div>
          <span>Available</span>
          <strong>{wallet.available} TIME</strong>
        </div>
        <div>
          <span>Escrow</span>
          <strong>{wallet.escrow} TIME</strong>
        </div>
        <div>
          <span>Earned</span>
          <strong>{wallet.earned} TIME</strong>
        </div>
      </div>
      <p className="muted">Demo ledger only. No real Ethereum transaction.</p>
      <div className="list">
        {wallet.transactions.map((tx) => (
          <div key={tx.id} className="transaction-row">
            <span>
              <strong>{tx.label}</strong>
              <small>
                {tx.type} · {tx.status}
              </small>
            </span>
            <b>
              {tx.amount > 0 ? "+" : ""}
              {tx.amount} TIME
            </b>
          </div>
        ))}
      </div>
    </section>
  );
}
