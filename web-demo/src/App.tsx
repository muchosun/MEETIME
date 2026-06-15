import { useMemo, useState } from "react";
import { Shell, type Tab } from "./components/Shell";
import { demoUsers, initialHostIncomingRequests, initialWallet } from "./data/demoData";
import {
  acceptBooking,
  cancelBooking,
  createBooking,
  markCheckIn,
  markComplete,
  markNoShow,
  openDispute,
  rejectBooking
} from "./domain/bookings";
import { freezeEscrow, freezeNoShowEscrow, holdEscrow, refundEscrow, refundRejectedEscrow, releaseEscrow } from "./domain/ledger";
import type {
  Booking,
  DemoUser,
  HostIncomingRequest,
  HostOffer,
  PlaceType,
  ViewerProfile,
  ViewerPublicProfile,
  VisibilityStatus,
  WalletState
} from "./domain/types";
import { canHoldEscrow, connectWallet, disconnectWallet, REQUIRED_NETWORK, switchNetwork, topUpTime } from "./domain/wallet";
import { BookingScreen } from "./screens/BookingScreen";
import { BookScreen } from "./screens/BookScreen";
import { DiscoverScreen } from "./screens/DiscoverScreen";
import { MyProfileScreen } from "./screens/MyProfileScreen";
import { OnboardingScreen } from "./screens/OnboardingScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { WalletScreen } from "./screens/WalletScreen";

type Flow = "discover" | "profile" | "book";

const defaultHostOffer: HostOffer = {
  acceptingRequests: true,
  prices: [
    { duration: 30, time: 12, enabled: true },
    { duration: 45, time: 18, enabled: true },
    { duration: 60, time: 24, enabled: true },
    { duration: 90, time: 36, enabled: false }
  ],
  slots: [
    { label: "Today 18:00", enabled: true },
    { label: "Today 19:30", enabled: true },
    { label: "Today 21:00", enabled: true },
    { label: "Tomorrow 11:00", enabled: false }
  ],
  places: ["Coffee shop", "Park", "Choose together"]
};

function createInitialWallet(): WalletState {
  if (typeof window === "undefined") return initialWallet;

  const params = new URLSearchParams(window.location.search);
  const walletMode = params.get("wallet");
  const networkMode = params.get("network");
  const available = walletMode === "low" ? 5 : initialWallet.available;
  const connected = walletMode !== "disconnected";

  return {
    ...initialWallet,
    connected,
    address: connected ? initialWallet.address : null,
    network: networkMode === "ethereum" ? "Ethereum" : REQUIRED_NETWORK,
    available,
    transactions:
      walletMode === "low"
        ? [
            {
              id: "seed-low",
              label: "Low demo TIME balance",
              amount: available,
              type: "admin",
              status: "posted"
            }
          ]
        : initialWallet.transactions
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>("discover");
  const [flow, setFlow] = useState<Flow>("discover");
  const [selectedUser, setSelectedUser] = useState<DemoUser>(demoUsers[0]);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [hostRequests, setHostRequests] = useState<HostIncomingRequest[]>(initialHostIncomingRequests);
  const [wallet, setWallet] = useState<WalletState>(createInitialWallet);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [viewer, setViewer] = useState<ViewerProfile>({
    profileComplete: false,
    kycStatus: "not_started",
    walletReady: true,
    visibility: "hidden",
    publicProfile: {
      displayName: "Alex",
      age: 26,
      city: "Dubai",
      interests: "Web3, coffee, product",
      intro: "I like short useful meetings with founders, product people and TIME holders.",
      meetingPrice: 12,
      safePlace: "Coffee shop"
    },
    hostOffer: defaultHostOffer
  });

  const bookingHost = useMemo(() => demoUsers.find((user) => user.id === booking?.hostId), [booking]);
  const canDiscover = viewer.profileComplete && viewer.kycStatus === "verified";
  const appReady = onboardingComplete && canDiscover;

  const completeProfile = (publicProfile?: ViewerPublicProfile) => {
    setViewer((current) => ({
      ...current,
      publicProfile: publicProfile ?? current.publicProfile,
      profileComplete: true
    }));
  };

  const setVisibility = (visibility: VisibilityStatus) => {
    if (!canDiscover) return;
    setViewer((current) => ({ ...current, visibility }));
  };

  const publishAndEnterDiscover = () => {
    setViewer((current) => ({ ...current, visibility: "live" }));
    setOnboardingComplete(true);
    setFlow("discover");
    setActiveTab("discover");
  };

  const changeTab = (tab: Tab) => {
    if (tab === "discover" && !appReady) {
      setActiveTab("profile");
      return;
    }

    if (tab === "discover") {
      setFlow("discover");
    }

    setActiveTab(tab);
  };

  const activeHostState =
    booking && ["requested", "booked", "checked_in"].includes(booking.status)
      ? { hostId: booking.hostId, state: booking.status === "requested" ? ("requested" as const) : ("busy" as const) }
      : undefined;

  const updateHostPrice = (duration: number, delta: number) => {
    setViewer((current) => ({
      ...current,
      hostOffer: {
        ...current.hostOffer,
        prices: current.hostOffer.prices.map((item) =>
          item.duration === duration ? { ...item, time: Math.max(1, item.time + delta), enabled: true } : item
        )
      }
    }));
  };

  const toggleHostSlot = (label: string) => {
    setViewer((current) => ({
      ...current,
      hostOffer: {
        ...current.hostOffer,
        slots: current.hostOffer.slots.map((slot) => (slot.label === label ? { ...slot, enabled: !slot.enabled } : slot))
      }
    }));
  };

  const setAcceptingRequests = (acceptingRequests: boolean) => {
    setViewer((current) => ({
      ...current,
      hostOffer: {
        ...current.hostOffer,
        acceptingRequests
      }
    }));
  };

  const confirmBooking = (duration: number, place: PlaceType, slot: string) => {
    const nextBooking = createBooking(selectedUser, duration, place, slot);
    if (!canHoldEscrow(wallet, nextBooking.price)) return;

    setBooking(nextBooking);
    setWallet((current) => holdEscrow(current, nextBooking));
    setActiveTab("booking");
  };

  const hostAccept = () => {
    if (!booking || booking.status !== "requested") return;
    setBooking(acceptBooking(booking));
  };

  const hostReject = () => {
    if (!booking || booking.status !== "requested") return;
    const next = rejectBooking(booking);
    setBooking(next);
    setWallet((current) => refundRejectedEscrow(current, next));
  };

  const completeActor = (actor: "guest" | "host") => {
    if (!booking) return;

    const next = markComplete(booking, actor);
    setBooking(next);

    if (next.status === "completed" && booking.status !== "completed") {
      setWallet((current) => releaseEscrow(current, next));
    }
  };

  const manualRefund = () => {
    if (!booking || booking.escrowStatus === "released" || booking.escrowStatus === "refunded") return;
    const next = cancelBooking(booking);
    setBooking(next);
    setWallet((current) => refundEscrow(current, next));
  };

  const timeoutNoShow = () => {
    if (!booking || booking.escrowStatus !== "held") return;
    const next = markNoShow(booking);
    setBooking(next);
    setWallet((current) => freezeNoShowEscrow(current, next));
  };

  const acceptIncomingRequest = (requestId: string) => {
    setHostRequests((current) =>
      current.map((request) =>
        request.id === requestId
          ? {
              ...request,
              status: "accepted",
              decidedAt: new Date().toISOString()
            }
          : request
      )
    );
  };

  const rejectIncomingRequest = (requestId: string) => {
    setHostRequests((current) =>
      current.map((request) =>
        request.id === requestId
          ? {
              ...request,
              status: "rejected",
              decidedAt: new Date().toISOString()
            }
          : request
      )
    );
  };

  return (
    <Shell activeTab={activeTab} discoverLocked={!appReady} showNav={appReady} onTabChange={changeTab}>
      {!appReady && (
        <OnboardingScreen
          viewer={viewer}
          onCompleteProfile={completeProfile}
          onSubmitKyc={() => setViewer((current) => ({ ...current, kycStatus: "pending", kycIssue: undefined }))}
          onRejectKyc={() =>
            setViewer((current) => ({
              ...current,
              kycStatus: "rejected",
              kycIssue: "Document photo was unreadable. Retake ID and liveness check."
            }))
          }
          onApproveKyc={() => setViewer((current) => ({ ...current, kycStatus: "verified", kycIssue: undefined }))}
          onPublishAndEnterDiscover={publishAndEnterDiscover}
        />
      )}
      {appReady && activeTab === "discover" && flow === "discover" && (
        <DiscoverScreen
          users={demoUsers}
          viewerVisibility={viewer.visibility}
          viewerHostOffer={viewer.hostOffer}
          activeHostState={activeHostState}
          onSetVisibility={setVisibility}
          onSelect={(user) => {
            setSelectedUser(user);
            setFlow("profile");
          }}
        />
      )}
      {appReady && activeTab === "discover" && flow === "profile" && (
        <ProfileScreen user={selectedUser} onBook={() => setFlow("book")} onBack={() => setFlow("discover")} />
      )}
      {appReady && activeTab === "discover" && flow === "book" && (
        <BookScreen
          user={selectedUser}
          wallet={wallet}
          onConfirm={confirmBooking}
          onBack={() => setFlow("profile")}
          onConnectWallet={() => setWallet(connectWallet)}
          onSwitchNetwork={() => setWallet((current) => switchNetwork(current))}
          onTopUp={() => setWallet((current) => topUpTime(current, 20))}
        />
      )}
      {appReady && activeTab === "booking" && (
        <BookingScreen
          booking={booking}
          host={bookingHost}
          incomingRequests={hostRequests}
          onAcceptIncoming={acceptIncomingRequest}
          onRejectIncoming={rejectIncomingRequest}
          onGuestCheckIn={() => booking && setBooking(markCheckIn(booking, "guest"))}
          onHostCheckIn={() => booking && setBooking(markCheckIn(booking, "host"))}
          onHostAccept={hostAccept}
          onHostReject={hostReject}
          onGuestComplete={() => completeActor("guest")}
          onHostComplete={() => completeActor("host")}
          onCancel={manualRefund}
          onNoShow={timeoutNoShow}
          onDispute={() => {
            if (!booking || booking.escrowStatus === "released" || booking.escrowStatus === "refunded") return;
            const next = openDispute(booking);
            setBooking(next);
            setWallet((current) => freezeEscrow(current, next));
          }}
        />
      )}
      {appReady && activeTab === "wallet" && (
        <WalletScreen
          wallet={wallet}
          onConnect={() => setWallet(connectWallet)}
          onDisconnect={() => setWallet(disconnectWallet)}
          onSwitchNetwork={(network) => setWallet((current) => switchNetwork(current, network))}
          onTopUp={() => setWallet((current) => topUpTime(current, 20))}
        />
      )}
      {appReady && activeTab === "profile" && (
        <MyProfileScreen
          viewer={viewer}
          onCompleteProfile={() => completeProfile()}
          onSubmitKyc={() => setViewer((current) => ({ ...current, kycStatus: "pending", kycIssue: undefined }))}
          onApproveKyc={() => setViewer((current) => ({ ...current, kycStatus: "verified", kycIssue: undefined }))}
          onSetVisibility={setVisibility}
          onSetAcceptingRequests={setAcceptingRequests}
          onUpdateHostPrice={updateHostPrice}
          onToggleHostSlot={toggleHostSlot}
          onEnterDiscover={() => {
            if (!canDiscover) return;
            setFlow("discover");
            setActiveTab("discover");
          }}
        />
      )}
    </Shell>
  );
}
