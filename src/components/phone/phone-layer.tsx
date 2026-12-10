"use client";

/**
 * Phone experience layer for the public site — one component that mounts
 * the glass bottom nav, the cinematic menu overlay, the network chip and
 * the install onboarding. Desktop (lg+) renders nothing; phones get the
 * app-like shell. Also applies stored phone preferences (lite, one-hand)
 * on first paint so the setting survives navigation.
 */
import * as React from "react";
import { usePathname } from "next/navigation";
import { PhoneBottomNav } from "@/components/phone/bottom-nav";
import { MenuOverlay, type PhoneMenuUser } from "@/components/phone/menu-overlay";
import { NetworkChip } from "@/components/phone/network-chip";
import { InstallCard } from "@/components/phone/install-card";
import { readPrefs } from "@/lib/phone-prefs";
import { haptic } from "@/lib/haptics";

export function PhoneLayer({ user }: { user: PhoneMenuUser }) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const pathname = usePathname();

  React.useEffect(() => {
    const prefs = readPrefs();
    const root = document.documentElement;
    root.classList.toggle("lite", prefs.lite);
    root.classList.toggle("one-hand", prefs.oneHand);
    root.classList.add("phone");
    // bottom padding so page content is never buried under the nav
    const style = document.createElement("style");
    style.id = "tatari-phone-pad";
    style.textContent = `@media (max-width: 767px){ body { padding-bottom: calc(78px + env(safe-area-inset-bottom, 0px)); } }`;
    document.head.appendChild(style);
    return () => {
      document.getElementById("tatari-phone-pad")?.remove();
      root.classList.remove("phone");
    };
  }, []);

  // close the menu on route change
  React.useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <NetworkChip />
      <PhoneBottomNav onMenu={() => setMenuOpen(true)} />
      <MenuOverlay
        open={menuOpen}
        onClose={() => {
          haptic("tap");
          setMenuOpen(false);
        }}
        user={user}
      />
      <InstallCard />
    </>
  );
}
