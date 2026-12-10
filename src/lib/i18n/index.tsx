"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { en } from "./en";
import { amFull as am } from "./am-full";
import { LOCALE_COOKIE } from "./cookie";

export type Locale = "en" | "am";
export { LOCALE_COOKIE };

const dicts: Record<Locale, unknown> = { en, am };

function lookup(obj: unknown, path: string[]): unknown {
  let cur: unknown = obj;
  for (const seg of path) {
    if (cur === null || cur === undefined) return undefined;
    if (Array.isArray(cur)) {
      const idx = Number(seg);
      cur = Number.isNaN(idx) ? undefined : cur[idx];
    } else if (typeof cur === "object") {
      cur = (cur as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}

function interpolate(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

export type TFn = (key: string, vars?: Record<string, string | number>) => string;

type LocaleContextValue = {
  locale: Locale;
  t: TFn;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function makeT(locale: Locale): TFn {
  return (key, vars) => {
    const path = key.split(".");
    const localized = lookup(dicts[locale], path) ?? lookup(dicts.en, path);
    if (localized === undefined) {
      // Missing key: return the leaf segment so the UI never renders "undefined"
      return path[path.length - 1] ?? key;
    }
    if (typeof localized === "string") return interpolate(localized, vars);
    // Arrays/objects (FAQ lists, step flows, badge levels) pass through as-is
    return localized as unknown as string;
  };
}

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
    document.documentElement.lang = next === "am" ? "am" : "en";
    // Server components (metadata, SSR text) re-render with the cookie value
    window.location.reload();
  }, []);

  const value = useMemo(
    () => ({ locale, t: makeT(locale), setLocale }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}

export function useT(): TFn {
  return useLocale().t;
}
