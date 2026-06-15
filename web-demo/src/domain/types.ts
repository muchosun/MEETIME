export type VerificationBadge = "TIME verified" | "Profile checked" | "Safe meet";

export type KycStatus = "not_started" | "pending" | "rejected" | "verified";

export type VisibilityStatus = "hidden" | "today" | "live";

export type PlaceType = "Coffee shop" | "Park" | "Choose together";

export type WalletNetwork = "BNB Smart Chain" | "Ethereum";

export type ViewerPublicProfile = {
  displayName: string;
  age: number | null;
  city: string;
  interests: string;
  intro: string;
  meetingPrice: number;
  safePlace: PlaceType;
};

export type HostPriceOption = {
  duration: number;
  time: number;
  enabled: boolean;
};

export type HostSlot = {
  label: string;
  enabled: boolean;
};

export type HostOffer = {
  acceptingRequests: boolean;
  prices: HostPriceOption[];
  slots: HostSlot[];
  places: PlaceType[];
};

export type HostIncomingRequestStatus = "pending" | "accepted" | "rejected";

export type HostIncomingRequest = {
  id: string;
  guestName: string;
  guestAge: number;
  guestAvatar: string;
  distanceKm: number;
  rating: number;
  duration: number;
  place: PlaceType;
  slot: string;
  price: number;
  status: HostIncomingRequestStatus;
  riskSignals: string[];
  requestedAt: string;
  decidedAt?: string;
};

export type ViewerProfile = {
  profileComplete: boolean;
  kycStatus: KycStatus;
  kycIssue?: string;
  walletReady: boolean;
  visibility: VisibilityStatus;
  publicProfile: ViewerPublicProfile;
  hostOffer: HostOffer;
};

export type DemoUser = {
  id: string;
  name: string;
  age: number;
  avatar: string;
  distanceKm: number;
  status: "Available now" | "Available today" | "Scheduled";
  interests: string[];
  badges: VerificationBadge[];
  rating: number;
  bio: string;
  prices: { duration: number; time: number }[];
  location: { x: number; y: number };
};

export type BookingStatus =
  | "draft"
  | "requested"
  | "booked"
  | "checked_in"
  | "completed"
  | "cancelled"
  | "rejected"
  | "dispute"
  | "no_show";

export type HostResponse = "pending" | "accepted" | "rejected";

export type EscrowStatus = "none" | "held" | "released" | "refunded" | "split" | "frozen";

export type Booking = {
  id: string;
  hostId: string;
  duration: number;
  place: PlaceType;
  slot: string;
  price: number;
  fee: number;
  reward: number;
  status: BookingStatus;
  hostResponse: HostResponse;
  escrowStatus: EscrowStatus;
  guestCheckedIn: boolean;
  hostCheckedIn: boolean;
  guestCompleted: boolean;
  hostCompleted: boolean;
  requestedAt: string;
  acceptedAt?: string;
  rejectedAt?: string;
  releasedAt?: string;
  expiredAt?: string;
};

export type LedgerTransaction = {
  id: string;
  label: string;
  amount: number;
  type: "hold" | "release" | "reward" | "refund" | "fee" | "admin" | "topup";
  status: "posted" | "pending" | "frozen";
};

export type WalletState = {
  connected: boolean;
  network: WalletNetwork;
  address: string | null;
  available: number;
  escrow: number;
  earned: number;
  transactions: LedgerTransaction[];
};
