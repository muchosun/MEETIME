import { Coffee, MapPinned, Trees } from "lucide-react";
import { useMemo, useState } from "react";
import type { DemoUser, PlaceType, WalletState } from "../domain/types";
import { canHoldEscrow, REQUIRED_NETWORK } from "../domain/wallet";

type Props = {
  user: DemoUser;
  wallet: WalletState;
  onConfirm: (duration: number, place: PlaceType, slot: string) => void;
  onBack: () => void;
  onConnectWallet: () => void;
  onSwitchNetwork: () => void;
  onTopUp: () => void;
};

const places: PlaceType[] = ["Coffee shop", "Park", "Choose together"];
const slots = ["Today 18:00", "Today 19:30", "Today 21:00", "Tomorrow 11:00"];

const placeMeta = {
  "Coffee shop": { label: "Public place", Icon: Coffee },
  Park: { label: "Outdoor", Icon: Trees },
  "Choose together": { label: "Decide together", Icon: MapPinned }
};

export function BookScreen({ user, wallet, onConfirm, onBack, onConnectWallet, onSwitchNetwork, onTopUp }: Props) {
  const [duration, setDuration] = useState(user.prices[0].duration);
  const [place, setPlace] = useState<PlaceType>("Coffee shop");
  const [slot, setSlot] = useState(slots[1]);
  const price = useMemo(
    () => user.prices.find((item) => item.duration === duration)?.time ?? user.prices[0].time,
    [duration, user.prices]
  );
  const paymentReady = canHoldEscrow(wallet, price);
  const networkReady = wallet.network === REQUIRED_NETWORK;
  const balanceGap = Math.max(0, price - wallet.available);

  return (
    <section className="screen">
      <button className="ghost-button" type="button" onClick={onBack}>
        Back
      </button>
      <p className="eyebrow">Book time</p>
      <h2>{user.name}</h2>
      <div className="field">
        <span>1. Choose duration</span>
        <div className="segmented-grid">
          {user.prices.map((item) => (
            <button
              key={item.duration}
              className={duration === item.duration ? "segment active" : "segment"}
              type="button"
              onClick={() => setDuration(item.duration)}
            >
              <strong>{item.duration}</strong>
              <small>min</small>
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>2. Choose time</span>
        <div className="slot-grid">
          {slots.map((item) => (
            <button key={item} className={slot === item ? "slot active" : "slot"} type="button" onClick={() => setSlot(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>3. Choose place</span>
        <div className="place-stack">
          {places.map((item) => (
            <button
              key={item}
              className={place === item ? "place-option active" : "place-option"}
              type="button"
              onClick={() => setPlace(item)}
            >
              {(() => {
                const { Icon, label } = placeMeta[item];
                return (
                  <>
                    <Icon size={21} />
                    <span>
                      <strong>{item}</strong>
                      <small>{label}</small>
                    </span>
                  </>
                );
              })()}
            </button>
          ))}
        </div>
      </div>
      <div className="summary-card">
        <span>4. Request and escrow</span>
        <strong>
          {price} TIME · {slot}
        </strong>
        <small>TIME is held in demo escrow while the host accepts or rejects this request.</small>
      </div>
      <div className={paymentReady ? "payment-card ready" : "payment-card blocked"}>
        <span>Payment readiness</span>
        <strong>
          {paymentReady
            ? "Wallet ready"
            : !wallet.connected
              ? "Connect wallet to book"
              : !networkReady
                ? `Switch to ${REQUIRED_NETWORK}`
                : "Not enough TIME"}
        </strong>
        <small>
          {wallet.connected ? `${wallet.address} · ${wallet.network}` : "No wallet connected"}
        </small>
        <div className="payment-metrics">
          <div>
            <span>Available</span>
            <strong>{wallet.available} TIME</strong>
          </div>
          <div>
            <span>Escrow</span>
            <strong>{price} TIME</strong>
          </div>
        </div>
        {!wallet.connected && (
          <button className="primary-button compact-action" type="button" onClick={onConnectWallet}>
            Connect wallet
          </button>
        )}
        {wallet.connected && !networkReady && (
          <button className="primary-button compact-action" type="button" onClick={onSwitchNetwork}>
            Switch network
          </button>
        )}
        {wallet.connected && networkReady && !paymentReady && (
          <>
            <small>Need {balanceGap} TIME more for this escrow hold.</small>
            <button className="primary-button compact-action" type="button" onClick={onTopUp}>
              Top up 20 TIME
            </button>
          </>
        )}
      </div>
      <button className="primary-button" type="button" disabled={!paymentReady} onClick={() => onConfirm(duration, place, slot)}>
        {paymentReady ? "Send request and hold TIME" : "Resolve payment first"}
      </button>
    </section>
  );
}
