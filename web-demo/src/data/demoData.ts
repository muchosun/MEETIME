import type { DemoUser, HostIncomingRequest, WalletState } from "../domain/types";

export const demoUsers: DemoUser[] = [
  {
    id: "alina",
    name: "Alina",
    age: 26,
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=320&q=80",
    distanceKm: 2.1,
    status: "Available now",
    interests: ["Coffee", "Yoga", "Art", "Travel"],
    badges: ["TIME verified", "Profile checked", "Safe meet"],
    rating: 4.9,
    bio: "Coffee lover, early-stage founder, always open to meeting crypto people nearby.",
    prices: [
      { duration: 30, time: 12 },
      { duration: 45, time: 18 },
      { duration: 60, time: 24 },
      { duration: 90, time: 36 }
    ],
    location: { x: 56, y: 32 }
  },
  {
    id: "max",
    name: "Max",
    age: 28,
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=320&q=80",
    distanceKm: 3.4,
    status: "Available today",
    interests: ["Web3", "Fitness", "Startups"],
    badges: ["Profile checked"],
    rating: 4.7,
    bio: "Builder in crypto and fintech. Good for quick coffee or event networking.",
    prices: [
      { duration: 45, time: 18 },
      { duration: 90, time: 36 }
    ],
    location: { x: 32, y: 58 }
  },
  {
    id: "daria",
    name: "Daria",
    age: 25,
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=320&q=80",
    distanceKm: 1.7,
    status: "Available now",
    interests: ["Design", "Events", "Dubai"],
    badges: ["TIME verified", "Safe meet"],
    rating: 4.8,
    bio: "Design lead exploring TIME Universe. Open to short public meetups.",
    prices: [
      { duration: 30, time: 12 },
      { duration: 45, time: 18 }
    ],
    location: { x: 72, y: 66 }
  }
];

export const initialWallet: WalletState = {
  connected: true,
  network: "BNB Smart Chain",
  address: "0x7A41...TIME",
  available: 120,
  escrow: 0,
  earned: 0,
  transactions: [
    {
      id: "seed",
      label: "Demo TIME balance",
      amount: 120,
      type: "admin",
      status: "posted"
    }
  ]
};

export const initialHostIncomingRequests: HostIncomingRequest[] = [
  {
    id: "incoming-maya-1930",
    guestName: "Maya",
    guestAge: 29,
    guestAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=320&q=80",
    distanceKm: 1.4,
    rating: 4.8,
    duration: 30,
    place: "Coffee shop",
    slot: "Today 19:30",
    price: 12,
    status: "pending",
    riskSignals: ["KYC verified", "Wallet escrow held", "2 previous meets"],
    requestedAt: new Date().toISOString()
  }
];
