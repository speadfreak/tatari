"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { useT } from "@/lib/i18n";
import { loginAction, registerAction, type AuthState } from "@/actions/auth";
import { Button, Input, Label, Select } from "@/components/ui/primitives";
import { LogoMark } from "@/components/site/logo";
import { AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  INVALID: "Wrong username or password. Usernames are not case-sensitive — check Caps Lock and try again.",
  TAKEN: "That username, email or phone is already registered.",
  RATE_LIMITED: "Too many attempts. Wait a few minutes and try again.",
  DB_UNCONFIGURED: "The database is not connected yet, so sign-in is unavailable. The owner needs to set DATABASE_URL in hosting, then sign-in works instantly.",
  DB_ERROR: "Something went wrong saving your account. Please try again.",
  CONSENT_REQUIRED: "Consent must be recorded to register a worker.",
  NO_TRANSACTION: "Reviews are only possible after a confirmed, completed job or booking.",
};

export function LoginForm({ next }: { next?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, null);
  const err = state?.error ? ERROR_MESSAGES[state.error] ?? t("common.error") : null;
  const [showPw, setShowPw] = React.useState(false);

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <LogoMark size={48} />
        <h1 className="font-display text-3xl font-bold">{t("auth.loginTitle")}</h1>
        <p className="text-sm text-muted">{t("auth.loginSubtitle")}</p>
      </div>
      <form action={action} className="space-y-4">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        <div>
          <Label htmlFor="identifier">{t("auth.identifier")}</Label>
          <Input
            id="identifier"
            name="identifier"
            required
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="admin"
          />
        </div>
        <div>
          <Label htmlFor="password">{t("auth.password")}</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPw ? "text" : "password"}
              required
              autoComplete="current-password"
              className="pe-12"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
              aria-pressed={showPw}
              className="absolute inset-y-0 end-2 my-auto grid size-9 place-items-center rounded-lg text-muted transition-colors hover:text-gold"
            >
              {showPw ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
        {err && (
          <p className="flex items-start gap-2 rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {err}
          </p>
        )}
        <Button type="submit" disabled={pending} className="w-full" size="lg">
          {pending ? <Loader2 className="animate-spin" /> : null}
          {pending ? t("common.sending") : t("auth.loginCta")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {t("auth.noAccount")}{" "}
        <Link href="/register" className="font-medium text-gold hover:underline">
          {t("auth.registerCta")}
        </Link>
      </p>
      <p className="mt-4 rounded-xl border border-line bg-surface/60 p-3 text-center text-xs text-muted">
        {t("auth.demoNote")}
      </p>
    </div>
  );
}

export function RegisterForm({ initialRole }: { initialRole?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, null);
  const err = state?.error ? ERROR_MESSAGES[state.error] ?? t("common.error") : null;
  const roles = ["WORKER", "EMPLOYER_OWNER", "CUSTOMER", "AGENT"] as const;

  return (
    <div className="w-full max-w-lg">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <LogoMark size={48} />
        <h1 className="font-display text-3xl font-bold">{t("auth.registerTitle")}</h1>
        <p className="text-sm text-muted">{t("auth.registerSubtitle")}</p>
      </div>
      <form action={action} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">{t("auth.fullName")}</Label>
            <Input id="name" name="name" required minLength={2} />
          </div>
          <div>
            <Label htmlFor="role">{t("auth.role")}</Label>
            <Select id="role" name="role" defaultValue={roles.includes(initialRole as (typeof roles)[number]) ? initialRole : "WORKER"}>
              <option value="WORKER">{t("auth.roleWorker")}</option>
              <option value="EMPLOYER_OWNER">{t("auth.roleEmployer")}</option>
              <option value="CUSTOMER">{t("auth.roleCustomer")}</option>
              <option value="AGENT">{t("auth.roleAgent")}</option>
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="username">Username</Label>
          <Input id="username" name="username" placeholder="abebe_mason" pattern="[a-zA-Z0-9_]{3,32}" />
          <p className="mt-1 text-xs text-muted">{t("auth.usernameHint")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="email">{t("auth.emailOptional")}</Label>
            <Input id="email" name="email" type="email" autoComplete="email" />
          </div>
          <div>
            <Label htmlFor="phone">{t("auth.phoneOptional")}</Label>
            <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+251…" />
          </div>
        </div>
        <div>
          <Label htmlFor="password">{t("auth.password")}</Label>
          <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          <p className="mt-1 text-xs text-muted">{t("auth.passwordHint")}</p>
        </div>
        {err && (
          <p className="flex items-center gap-2 rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" /> {err}
          </p>
        )}
        <Button type="submit" disabled={pending} className="w-full" size="lg">
          {pending ? <Loader2 className="animate-spin" /> : null}
          {t("auth.registerCta")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        {t("nav.login")}?{" "}
        <Link href="/login" className="font-medium text-gold hover:underline">
          {t("auth.loginCta")}
        </Link>
      </p>
    </div>
  );
}
