import { Calendar, Lock, Search, User, Wallet } from "lucide-react";
import type { ReactNode } from "react";

export type Tab = "discover" | "booking" | "wallet" | "profile";

type ShellProps = {
  activeTab: Tab;
  discoverLocked?: boolean;
  showNav?: boolean;
  onTabChange: (tab: Tab) => void;
  children: ReactNode;
};

const tabs = [
  { id: "discover" as const, label: "Discover", icon: Search },
  { id: "booking" as const, label: "Bookings", icon: Calendar },
  { id: "wallet" as const, label: "Wallet", icon: Wallet },
  { id: "profile" as const, label: "Profile", icon: User }
];

export function Shell({ activeTab, discoverLocked = false, showNav = true, onTabChange, children }: ShellProps) {
  return (
    <main className="app">
      <section className="phone">
        <div className="phone-content">{children}</div>
        {showNav && (
          <nav className="bottom-nav" aria-label="Main navigation">
            {tabs.map((tab) => {
              const locked = tab.id === "discover" && discoverLocked;
              const Icon = locked ? Lock : tab.icon;
              return (
                <button
                  key={tab.id}
                  className={[
                    "nav-item",
                    activeTab === tab.id ? "nav-item-active" : "",
                    locked ? "nav-item-locked" : ""
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => onTabChange(tab.id)}
                  type="button"
                  aria-label={locked ? "Discover locked until KYC verification" : tab.label}
                >
                  <Icon size={19} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </section>
    </main>
  );
}
