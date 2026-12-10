"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { flags } from "@/lib/flags";
import { Button } from "@/components/ui/primitives";

type Msg = { role: "user" | "assistant"; content: string };

export function AiChatWidget() {
  const t = useT();
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [msgs, setMsgs] = React.useState<Msg[]>([]);

  /* The phone bottom-nav "Chat" tab opens the assistant via this event. */
  React.useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener("tatari:chat-open", openChat);
    return () => window.removeEventListener("tatari:chat-open", openChat);
  }, []);

  if (!flags.aiChat) return null;

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history: msgs.slice(-6) }),
      });
      const data = (await res.json()) as { reply?: string; error?: { message?: string } };
      setMsgs((m) => [
        ...m,
        { role: "assistant", content: data.reply ?? data.error?.message ?? t("common.error") },
      ]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: t("common.error") }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t("ai.launcher")}
        className="fixed bottom-20 end-5 z-40 grid size-13 place-items-center rounded-full bg-gold p-3.5 text-[#171105] shadow-[0_10px_30px_-8px_rgba(232,163,23,0.6)] transition-transform hover:scale-105"
      >
        {open ? <X className="size-5" /> : <MessageCircle className="size-5" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-[9.5rem] end-5 z-40 flex h-[420px] w-[min(92vw,360px)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow)]"
            role="dialog"
            aria-label={t("ai.title")}
          >
            <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-4 py-3">
              <span className="grid size-9 place-items-center rounded-full bg-gold-soft text-gold">
                <Bot className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">{t("ai.title")}</p>
                <p className="text-[10px] text-muted">{t("ai.subtitle")}</p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-3.5" data-lenis-prevent>
              <p className="rounded-xl border border-line bg-surface-2 p-2.5 text-[11px] leading-relaxed text-muted">
                {t("ai.honestNote")}
              </p>
              {msgs.length === 0 && (
                <div className="flex flex-wrap gap-2">
                  {(t("ai.suggestions") as unknown as string[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-gold hover:text-gold"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {msgs.map((m, i) => (
                <div
                  key={i}
                  className={
                    m.role === "user"
                      ? "ms-auto max-w-[85%] rounded-2xl rounded-br-sm bg-gold px-3.5 py-2 text-sm text-[#171105]"
                      : "max-w-[88%] rounded-2xl rounded-bl-sm bg-surface-2 px-3.5 py-2 text-sm leading-relaxed text-ink"
                  }
                >
                  {m.content}
                </div>
              ))}
              {busy && <div className="animate-pulse-soft text-xs text-muted">…</div>}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 border-t border-line p-3"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("ai.placeholder")}
                className="h-10 flex-1 rounded-full border border-line bg-bg px-4 text-sm focus:border-gold focus:outline-none"
                aria-label={t("ai.placeholder")}
              />
              <Button size="icon" type="submit" disabled={busy || !input.trim()} aria-label={t("common.submit")}>
                <Send className="size-4" />
              </Button>
            </form>
            <div className="border-t border-line px-3.5 py-2 text-center">
              <Link href="/contact" className="text-xs text-gold underline underline-offset-4">
                {t("ai.escalation")} →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
