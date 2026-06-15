import { Minus, Plus } from "lucide-react";
import type { ViewerProfile, VisibilityStatus } from "../domain/types";

type Props = {
  viewer: ViewerProfile;
  onCompleteProfile: () => void;
  onSubmitKyc: () => void;
  onApproveKyc: () => void;
  onSetVisibility: (visibility: VisibilityStatus) => void;
  onSetAcceptingRequests: (acceptingRequests: boolean) => void;
  onUpdateHostPrice: (duration: number, delta: number) => void;
  onToggleHostSlot: (label: string) => void;
  onEnterDiscover: () => void;
};

export function MyProfileScreen({
  viewer,
  onCompleteProfile,
  onSubmitKyc,
  onApproveKyc,
  onSetVisibility,
  onSetAcceptingRequests,
  onUpdateHostPrice,
  onToggleHostSlot,
  onEnterDiscover
}: Props) {
  const verified = viewer.profileComplete && viewer.kycStatus === "verified";
  const canPublish = verified;
  const profile = viewer.publicProfile;
  const offer = viewer.hostOffer;
  const enabledSlots = offer.slots.filter((slot) => slot.enabled);
  const enabledPrices = offer.prices.filter((price) => price.enabled);
  const startingPrice = enabledPrices.length > 0 ? Math.min(...enabledPrices.map((price) => price.time)) : profile.meetingPrice;
  const visibilityLabel = viewer.visibility === "live" ? "Live now" : viewer.visibility === "today" ? "Visible today" : "Hidden";
  const nextAction = !viewer.profileComplete
    ? "Complete public profile"
    : viewer.kycStatus === "not_started"
      ? "Start KYC / KIWAC"
      : viewer.kycStatus === "pending"
        ? "Approve demo KYC"
        : viewer.kycStatus === "rejected"
          ? "Retry KYC"
          : viewer.visibility === "hidden"
            ? "Go visible"
            : "Open Discover";

  const handlePrimary = () => {
    if (!viewer.profileComplete) {
      onCompleteProfile();
      return;
    }

    if (viewer.kycStatus === "not_started") {
      onSubmitKyc();
      return;
    }

    if (viewer.kycStatus === "pending") {
      onApproveKyc();
      return;
    }

    if (viewer.kycStatus === "rejected") {
      onSubmitKyc();
      return;
    }

    if (viewer.visibility === "hidden") {
      onSetVisibility("live");
      return;
    }

    onEnterDiscover();
  };

  return (
    <section className="screen">
      <p className="eyebrow">Profile setup</p>
      <div className="my-profile-card">
        <div className="profile-avatar">{profile.displayName.slice(0, 1) || "T"}</div>
        <div>
          <h2>{profile.displayName || "Draft profile"}</h2>
          <p className="muted">
            {profile.city || "City not set"} · {verified ? "Verified TIME holder" : "Not published yet"}
          </p>
        </div>
      </div>

      <div className="onboarding-card">
        <span>{canPublish ? "Ready for Discover" : "Required before map access"}</span>
        <strong>{canPublish ? "Your profile can be published" : "Complete profile and KYC first"}</strong>
        <small>Discover opens after profile completion and KYC/KIWAC verification. TIME wallet is checked before escrow hold.</small>
        <button className="primary-button" type="button" onClick={handlePrimary}>
          {nextAction}
        </button>
      </div>

      <div className="progress-list">
        <span className={viewer.profileComplete ? "done" : ""}>Profile complete</span>
        <span
          className={
            viewer.kycStatus === "verified" ? "done" : viewer.kycStatus === "pending" ? "pending" : viewer.kycStatus === "rejected" ? "error" : ""
          }
        >
          KYC{" "}
          {viewer.kycStatus === "verified"
            ? "verified"
            : viewer.kycStatus === "pending"
              ? "pending"
              : viewer.kycStatus === "rejected"
                ? "rejected"
                : "required"}
        </span>
        <span className={viewer.walletReady ? "done" : ""}>Payment ready</span>
        <span className={canPublish ? "done" : ""}>Discover access</span>
      </div>

      <div className="settings-list">
        <div>
          <span>Map visibility</span>
          <strong>{visibilityLabel}</strong>
        </div>
        <div>
          <span>Public profile</span>
          <strong>{viewer.profileComplete ? `${profile.age} · ${profile.interests}` : "Draft"}</strong>
        </div>
        <div>
          <span>KYC status</span>
          <strong>
            {viewer.kycStatus === "verified"
              ? "Verified"
              : viewer.kycStatus === "pending"
                ? "Review pending"
                : viewer.kycStatus === "rejected"
                  ? "Rejected"
                  : "Not started"}
          </strong>
        </div>
        <div>
          <span>TIME wallet</span>
          <strong>{viewer.walletReady ? "Checked before booking" : "Required before escrow"}</strong>
        </div>
        <div>
          <span>Location privacy</span>
          <strong>Approximate until booking</strong>
        </div>
      </div>

      {verified && (
        <div className="host-offer-card">
          <span>Host availability</span>
          <strong>{offer.acceptingRequests ? "Accepting requests" : "Requests paused"}</strong>
          <small>
            {visibilityLabel} · {enabledSlots.length} slots open · from {startingPrice} TIME
          </small>

          <div className="visibility-actions">
            <button className={viewer.visibility === "live" ? "active" : ""} onClick={() => onSetVisibility("live")} type="button">
              Go live now
            </button>
            <button className={viewer.visibility === "today" ? "active" : ""} onClick={() => onSetVisibility("today")} type="button">
              Visible today
            </button>
            <button className={viewer.visibility === "hidden" ? "active" : ""} onClick={() => onSetVisibility("hidden")} type="button">
              Hide from map
            </button>
          </div>

          <div className="request-actions">
            <button className={offer.acceptingRequests ? "active" : ""} onClick={() => onSetAcceptingRequests(true)} type="button">
              Accept requests
            </button>
            <button className={!offer.acceptingRequests ? "active" : ""} onClick={() => onSetAcceptingRequests(false)} type="button">
              Pause requests
            </button>
          </div>
        </div>
      )}

      {verified && (
        <div className="price-editor">
          <span>TIME pricing</span>
          {offer.prices.map((price) => (
            <div key={price.duration} className={price.enabled ? "price-editor-row active" : "price-editor-row"}>
              <span>{price.duration} min</span>
              <div className="price-stepper">
                <button type="button" aria-label={`Decrease ${price.duration} min price`} onClick={() => onUpdateHostPrice(price.duration, -1)}>
                  <Minus size={15} />
                </button>
                <strong>{price.time} TIME</strong>
                <button type="button" aria-label={`Increase ${price.duration} min price`} onClick={() => onUpdateHostPrice(price.duration, 1)}>
                  <Plus size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {verified && (
        <div className="availability-slots">
          <span>Open slots</span>
          <div className="slot-grid">
            {offer.slots.map((slot) => (
              <button key={slot.label} className={slot.enabled ? "slot-toggle active" : "slot-toggle"} type="button" onClick={() => onToggleHostSlot(slot.label)}>
                <strong>{slot.label}</strong>
                <small>{slot.enabled ? "Open" : "Closed"}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="summary-card">
        <span>Public offer</span>
        <strong>
          {enabledPrices[0]?.duration ?? 30} min / {startingPrice} TIME · {profile.safePlace}
        </strong>
        <small>{profile.intro || "Shown on the map only after KYC and visibility are enabled."}</small>
      </div>
    </section>
  );
}
