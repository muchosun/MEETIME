import { Clock, MapPin, ShieldCheck, UserRound, WalletCards } from "lucide-react";
import { useState } from "react";
import type { PlaceType, ViewerProfile, ViewerPublicProfile } from "../domain/types";

type Props = {
  viewer: ViewerProfile;
  onCompleteProfile: (profile: ViewerPublicProfile) => void;
  onSubmitKyc: () => void;
  onRejectKyc: () => void;
  onApproveKyc: () => void;
  onPublishAndEnterDiscover: () => void;
};

export function OnboardingScreen({
  viewer,
  onCompleteProfile,
  onSubmitKyc,
  onRejectKyc,
  onApproveKyc,
  onPublishAndEnterDiscover
}: Props) {
  const [step, setStep] = useState(0);
  const [profileDraft, setProfileDraft] = useState<ViewerPublicProfile>(viewer.publicProfile);
  const [profileErrors, setProfileErrors] = useState<string[]>([]);

  const steps = ["Welcome", "Profile", "KYC", "Publish"];
  const currentStep = Math.min(step, steps.length - 1);
  const readyToPublish = viewer.profileComplete && viewer.kycStatus === "verified" && viewer.walletReady;
  const kycStatusLabel =
    viewer.kycStatus === "pending"
      ? "Review pending"
      : viewer.kycStatus === "rejected"
        ? "KYC rejected"
        : viewer.kycStatus === "verified"
          ? "Verified"
          : "Not started";

  const continueFromWelcome = () => setStep(1);
  const saveProfile = () => {
    const errors = validatePublicProfile(profileDraft);
    setProfileErrors(errors);

    if (errors.length > 0) return;

    onCompleteProfile(profileDraft);
    setStep(2);
  };
  const submitKyc = () => onSubmitKyc();
  const retryKyc = () => onSubmitKyc();
  const approveKyc = () => {
    onApproveKyc();
    setStep(3);
  };
  const updateProfile = <Key extends keyof ViewerPublicProfile>(key: Key, value: ViewerPublicProfile[Key]) => {
    setProfileDraft((current) => ({ ...current, [key]: value }));
    if (profileErrors.length > 0) setProfileErrors([]);
  };

  return (
    <section className="screen onboarding-screen">
      <div className="onboarding-top">
        <div className="brand-mark compact">T</div>
        <div>
          <p className="eyebrow">MEETIME</p>
          <h1>{steps[currentStep]}</h1>
        </div>
      </div>

      <div className="step-dots" aria-label="Onboarding progress">
        {steps.map((item, index) => (
          <span key={item} className={index <= currentStep ? "active" : ""} />
        ))}
      </div>

      {currentStep === 0 && (
        <>
          <div className="hero-panel onboarding-hero">
            <MapPin size={24} />
            <strong>Meet verified TIME holders nearby</strong>
            <small>Set up your public profile, pass verification and publish your availability when you are ready.</small>
          </div>
          <div className="setup-grid">
            <div>
              <UserRound size={18} />
              <span>Profile first</span>
            </div>
            <div>
              <ShieldCheck size={18} />
              <span>KYC before map</span>
            </div>
            <div>
              <WalletCards size={18} />
              <span>TIME wallet ready</span>
            </div>
          </div>
          <button className="primary-button" type="button" onClick={continueFromWelcome}>
            Start setup
          </button>
        </>
      )}

      {currentStep === 1 && (
        <>
          <div className="onboarding-card">
            <span>Public profile</span>
            <strong>Tell people who they are meeting before you appear nearby</strong>
            <small>Required public data: photo, display name, city, interests, intro, meeting price and safe places.</small>
          </div>
          <div className="profile-form">
            <label className="form-field">
              <span>Display name</span>
              <input
                aria-label="Display name"
                value={profileDraft.displayName}
                onChange={(event) => updateProfile("displayName", event.target.value)}
              />
            </label>
            <label className="form-field compact">
              <span>Age</span>
              <input
                aria-label="Age"
                inputMode="numeric"
                min={18}
                type="number"
                value={profileDraft.age ?? ""}
                onChange={(event) => updateProfile("age", event.target.value ? Number(event.target.value) : null)}
              />
            </label>
            <label className="form-field compact">
              <span>City</span>
              <input aria-label="City" value={profileDraft.city} onChange={(event) => updateProfile("city", event.target.value)} />
            </label>
            <label className="form-field">
              <span>Interests</span>
              <input
                aria-label="Interests"
                value={profileDraft.interests}
                onChange={(event) => updateProfile("interests", event.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Intro</span>
              <textarea aria-label="Intro" value={profileDraft.intro} onChange={(event) => updateProfile("intro", event.target.value)} />
            </label>
            <label className="form-field compact">
              <span>30 min price</span>
              <input
                aria-label="Meeting price"
                inputMode="numeric"
                min={1}
                type="number"
                value={profileDraft.meetingPrice}
                onChange={(event) => updateProfile("meetingPrice", Math.max(1, Number(event.target.value) || 1))}
              />
            </label>
            <label className="form-field compact">
              <span>Safe place</span>
              <select
                aria-label="Safe place"
                value={profileDraft.safePlace}
                onChange={(event) => updateProfile("safePlace", event.target.value as PlaceType)}
              >
                <option>Coffee shop</option>
                <option>Park</option>
                <option>Choose together</option>
              </select>
            </label>
          </div>

          {profileErrors.length > 0 && (
            <div className="error-card" role="alert">
              {profileErrors.map((error) => (
                <span key={error}>{error}</span>
              ))}
            </div>
          )}

          <button className="primary-button" type="button" onClick={saveProfile}>
            Save profile
          </button>
        </>
      )}

      {currentStep === 2 && (
        <>
          <div className="onboarding-card">
            <span>KYC / KIWAC verification</span>
            <strong>Required before Discover</strong>
            <small>MEETIME should not publish a user on the map until identity, age and safety checks are passed.</small>
          </div>
          <div className="setup-list">
            <div>
              <span>Status</span>
              <strong>{kycStatusLabel}</strong>
            </div>
            <div>
              <span>Data requested</span>
              <strong>18+ · country · ID · liveness</strong>
            </div>
            <div>
              <span>Map access</span>
              <strong>{viewer.kycStatus === "verified" ? "Unlocked" : "Locked"}</strong>
            </div>
          </div>
          {viewer.kycStatus === "rejected" && (
            <div className="error-card" role="alert">
              <strong>KYC rejected</strong>
              <span>{viewer.kycIssue ?? "Verification failed. Please retry the check."}</span>
            </div>
          )}
          <div className="readiness-strip">
            <span className="done">Profile ready</span>
            <span
              className={
                viewer.kycStatus === "verified" ? "done" : viewer.kycStatus === "pending" ? "pending" : viewer.kycStatus === "rejected" ? "error" : ""
              }
            >
              {viewer.kycStatus === "pending" ? "KYC review" : viewer.kycStatus === "rejected" ? "Retry needed" : "KYC gate"}
            </span>
            <span className={viewer.walletReady ? "done" : ""}>Wallet</span>
          </div>
          {viewer.kycStatus === "not_started" ? (
            <button className="primary-button" type="button" onClick={submitKyc}>
              Submit KYC
            </button>
          ) : viewer.kycStatus === "pending" ? (
            <div className="stacked-actions">
              <button className="primary-button" type="button" onClick={approveKyc}>
                Complete demo check
              </button>
              <button className="ghost-button stretch" type="button" onClick={onRejectKyc}>
                Simulate rejection
              </button>
            </div>
          ) : viewer.kycStatus === "rejected" ? (
            <button className="primary-button" type="button" onClick={retryKyc}>
              Retry KYC
            </button>
          ) : (
            <button className="primary-button" type="button" onClick={() => setStep(3)}>
              Continue to publish
            </button>
          )}
        </>
      )}

      {currentStep === 3 && (
        <>
          <div className="onboarding-card">
            <span>Publish availability</span>
            <strong>Go live when you want bookings</strong>
            <small>After KYC the user can decide whether to appear on the map now, today, or stay hidden.</small>
          </div>
          <div className="publish-readiness">
            <div className="done">
              <UserRound size={15} />
              <span>Profile complete</span>
            </div>
            <div className={viewer.kycStatus === "verified" ? "done" : ""}>
              <ShieldCheck size={15} />
              <span>KYC verified</span>
            </div>
            <div className={viewer.walletReady ? "done" : ""}>
              <WalletCards size={15} />
              <span>Wallet ready</span>
            </div>
            <div className="done">
              <Clock size={15} />
              <span>Slots priced</span>
            </div>
          </div>
          <div className="setup-list">
            <div>
              <span>Visibility</span>
              <strong>Live now</strong>
            </div>
            <div>
              <span>Default place</span>
              <strong>Public coffee</strong>
            </div>
            <div>
              <span>Privacy</span>
              <strong>Approximate location</strong>
            </div>
          </div>
          <button className="primary-button" type="button" onClick={onPublishAndEnterDiscover} disabled={!readyToPublish}>
            Publish and open Discover
          </button>
        </>
      )}
    </section>
  );
}

function validatePublicProfile(profile: ViewerPublicProfile) {
  const errors: string[] = [];

  if (profile.displayName.trim().length < 2) errors.push("Display name is required");
  if (!profile.age || profile.age < 18) errors.push("Age must be 18+");
  if (profile.city.trim().length < 2) errors.push("City is required");
  if (profile.interests.trim().length < 3) errors.push("Add at least one interest");
  if (profile.intro.trim().length < 20) errors.push("Intro must explain the meeting context");
  if (!profile.meetingPrice || profile.meetingPrice < 1) errors.push("Meeting price must be set");

  return errors;
}
