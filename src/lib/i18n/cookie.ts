/**
 * Locale cookie name — lives in its own module (no "use client") so both
 * server code and client code import a real value. Importing constants
 * from a "use client" file into server code yields a client-reference
 * stub, which silently breaks cookie reads (always falls back to "en").
 */
export const LOCALE_COOKIE = "tatari_locale";
