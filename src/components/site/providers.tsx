"use client";

import * as React from "react";
import { LocaleProvider, type Locale } from "@/lib/i18n";

/* framer-motion v12 drives scroll-linked values through native WAAPI
   scroll/view timelines when the browser supports them. Inside
   position:sticky pinned stories (the day sequence, the hero scene) those
   timelines mis-map — the timeline tracks element visibility across the
   whole document instead of the pinned progress — so beats freeze, land in
   the wrong scroll window, or never fade. Hiding the native timeline
   constructors before framer memoizes its support check forces framer's
   JS-driven scroll path, which recomputes from the real scroll position
   every frame and is correct everywhere. Must run before any render. */
if (typeof window !== "undefined") {
  const w = window as unknown as {
    ScrollTimeline?: unknown;
    ViewTimeline?: unknown;
    __tatariScrollPatch?: string;
  };
  w.ScrollTimeline = undefined;
  w.ViewTimeline = undefined;
  w.__tatariScrollPatch = "providers-v1";
}

/** dark = smoky charcoal · black = OLED true-black battery saver · light = warm paper */
export type Theme = "dark" | "black" | "light";

export const THEME_ORDER: Theme[] = ["dark", "black", "light"];

type Ctx = { theme: Theme; setTheme: (t: Theme) => void; cycleTheme: () => void };
const ThemeContext = React.createContext<Ctx | null>(null);

export function useTheme() {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme outside ThemeProvider");
  return ctx;
}

function applyTheme(t: Theme) {
  const root = document.documentElement;
  const dark = t === "dark" || t === "black";
  root.classList.toggle("dark", dark);
  root.classList.toggle("black", t === "black");
  root.classList.toggle("light", t === "light");
  root.style.colorScheme = dark ? "dark" : "light";
}

function ThemeProvider({ initialTheme, children }: { initialTheme: Theme; children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<Theme>(initialTheme);
  const setTheme = React.useCallback((t: Theme) => {
    setThemeState(t);
    document.cookie = `tatari_theme=${t};path=/;max-age=31536000;samesite=lax`;
    applyTheme(t);
  }, []);
  const cycleTheme = React.useCallback(() => {
    setTheme(THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length]);
  }, [theme, setTheme]);
  return <ThemeContext.Provider value={{ theme, setTheme, cycleTheme }}>{children}</ThemeContext.Provider>;
}

export function Providers({
  locale,
  theme,
  children,
}: {
  locale: Locale;
  theme: Theme;
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider initialTheme={theme}>
      <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
    </ThemeProvider>
  );
}
