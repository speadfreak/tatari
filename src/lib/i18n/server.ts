import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "./cookie";
import type { Locale } from "./index";

/** Server-side locale resolution (cookie → default). */
export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  const v = jar.get(LOCALE_COOKIE)?.value;
  return v === "am" ? "am" : "en";
}
