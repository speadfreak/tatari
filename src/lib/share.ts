"use client";

/**
 * Share the Web Share API way — native share sheet on phones, clipboard
 * fallback everywhere else. Returns what happened so callers can toast.
 */
export async function shareLink(data: { title: string; text?: string; url?: string }): Promise<"shared" | "copied" | "failed"> {
  const url = data.url ?? (typeof window !== "undefined" ? window.location.href : "");
  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ title: data.title, text: data.text, url });
      return "shared";
    }
  } catch (e) {
    // AbortError = user dismissed; treat as failed silently
    if ((e as Error)?.name === "AbortError") return "failed";
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
