"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, CloudUpload, Loader2, XCircle } from "lucide-react";
import { setHeroMediaPackAction, type AdminState } from "@/actions/admin";
import { cn } from "@/lib/utils";

/**
 * Super Admin hero background — UPLOAD from device.
 *
 * Drag & drop (or pick) an image; it is processed server-side into the
 * same responsive pack the bundled licensed photo uses (AVIF/WebP at
 * 1920/1080, a 9:16 phone crop, blur placeholder), stored in the
 * database, served from /api/media/… and applied to the live hero with
 * credit + license (still required — an upload alone never changes the
 * hero). Real upload progress via XHR; every failure state is honest.
 */

type UploadResult = {
  packId: string;
  sourceName: string;
  width: number;
  height: number;
  blur: string;
  variants: { variant: string; format: string; width: number; height: number; size: number }[];
  media: { url: string; portraitUrl: string };
};

type Phase = "idle" | "uploading" | "done";

const MAX = 4 * 1024 * 1024;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/tiff"];

function fmtBytes(n: number): string {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)}MB` : `${Math.round(n / 1024)}KB`;
}

export function HeroMediaUploader({ uploaderName }: { uploaderName: string }) {
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<UploadResult | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  // The apply step is a server action — its honest outcome (applied, or
  // exactly why not) is rendered under the form. No silent failures: the
  // admin must never be left guessing whether the hero changed.
  const [applyState, applyAction] = useActionState<AdminState, FormData>(setHeroMediaPackAction, null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const objectUrl = React.useRef<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  const upload = React.useCallback((file: File) => {
    setError(null);
    setResult(null);
    setPhase("uploading");
    setProgress(0);

    if (!OK_TYPES.includes(file.type)) {
      setError(`"${file.type || "unknown type"}" is not an image we can process — use JPEG, PNG, WebP, AVIF, GIF or TIFF.`);
      setPhase("idle");
      return;
    }
    if (file.size > MAX) {
      setError(`${fmtBytes(file.size)} is over the 4MB limit — export a smaller version and try again.`);
      setPhase("idle");
      return;
    }

    // Show the ORIGINAL locally while we process.
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(file);
    setPreviewUrl(objectUrl.current);

    const body = new FormData();
    body.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media-upload");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const res = (xhr.response ?? {}) as (UploadResult & { error?: string; message?: string; retryAfterSec?: number }) & { ok?: boolean };
      if (xhr.status === 200 && res.ok) {
        setResult(res);
        setPhase("done");
      } else if (xhr.status === 413 || res.error === "TOO_LARGE") {
        setError("Too large — the limit is 4MB.");
        setPhase("idle");
      } else if (res.error === "RATE_LIMITED") {
        setError(`Too many uploads — try again in ${res.retryAfterSec ?? 60}s.`);
        setPhase("idle");
      } else if (xhr.status === 403) {
        setError("You need Super Admin settings permission to upload media.");
        setPhase("idle");
      } else {
        setError(res.message || res.error || `Upload failed (HTTP ${xhr.status}).`);
        setPhase("idle");
      }
    };
    xhr.onerror = () => {
      setError("Network error — check the connection and try again.");
      setPhase("idle");
    };
    xhr.send(body);
  }, []);

  const onDrop = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) upload(file);
    },
    [upload],
  );

  return (
    <div className="grid gap-4 sm:col-span-2">
      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => phase !== "uploading" && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
          dragOver ? "border-gold bg-gold-soft" : "border-line bg-surface-2/60 hover:border-gold/60",
          phase === "uploading" && "pointer-events-none opacity-80",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={OK_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
        {phase === "uploading" ? (
          <>
            <Loader2 className="size-6 animate-spin text-gold" aria-hidden="true" />
            <p className="text-sm font-medium">Uploading & processing… {progress}%</p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gold transition-[width]" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-muted">Building AVIF/WebP at 1920/1080, a phone crop and a blur placeholder</p>
          </>
        ) : (
          <>
            <CloudUpload className="size-6 text-gold" aria-hidden="true" />
            <p className="text-sm font-medium">
              Drop a photo here — or <span className="text-gold underline">pick it from your device</span>
            </p>
            <p className="text-xs text-muted">
              JPEG, PNG, WebP, AVIF, GIF or TIFF · up to 4MB · landscape or portrait — both crops are generated for you
            </p>
          </>
        )}
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-xl border border-red/40 bg-red-soft px-4 py-3 text-sm text-red">
          <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}

      {phase === "done" && result && (
        <div className="grid gap-4 rounded-2xl border border-line bg-surface-2/60 p-4">
          <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
            <div className="overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.media.url} alt="Landscape crop generated from the upload" className="aspect-video w-full object-cover" />
              <p className="border-t border-line px-3 py-1.5 text-[11px] text-muted">landscape · desktop hero</p>
            </div>
            <div className="overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.media.portraitUrl} alt="Phone crop generated from the upload" className="aspect-[9/16] w-full object-cover" />
              <p className="border-t border-line px-3 py-1.5 text-[11px] text-muted">portrait · phones</p>
            </div>
          </div>

          <ul className="flex flex-wrap gap-1.5 text-[11px] text-muted">
            {result.variants.map((v) => (
              <li key={`${v.variant}-${v.format}`} className="rounded-full border border-line bg-surface px-2.5 py-1 font-mono">
                {v.variant}-{v.format} · {v.width}×{v.height} · {fmtBytes(v.size)}
              </li>
            ))}
          </ul>

          <form action={applyAction} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="pack_id" value={result.packId} />
            <input type="hidden" name="pack_blur" value={result.blur} />
            <input type="hidden" name="pack_source_name" value={result.sourceName} />
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Credit (shown on the hero)</span>
              <input
                name="pack_credit"
                defaultValue={uploaderName ? `Photo: ${uploaderName}` : ""}
                placeholder="Photographer / owner"
                className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
                required
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">License / rights (required)</span>
              <input
                name="pack_license"
                defaultValue="Own upload — rights cleared by uploader"
                className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm"
                required
              />
            </label>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <ApplyButton />
              <span className="text-xs text-muted">
                switch the hero to photo mode automatically · history-tracked · removes any link override
              </span>
            </div>
            {applyState?.ok && (
              <p className="flex items-start gap-2 rounded-xl border border-green/40 bg-green-soft px-4 py-3 text-sm text-green sm:col-span-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  Applied — the live hero now shows this photo. Open the homepage to confirm (a hard
                  refresh beats any stale tab).
                </span>
              </p>
            )}
            {applyState?.error && (
              <p className="flex items-start gap-2 rounded-xl border border-red/40 bg-red-soft px-4 py-3 text-sm text-red sm:col-span-2">
                <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {applyState.error}
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

/** Submit button with an honest pending state (server action in flight). */
function ApplyButton() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="h-11 rounded-full bg-gold px-6 text-sm font-medium text-[#171105] hover:bg-gold-deep disabled:opacity-60"
    >
      {pending ? "Applying…" : "Set as hero background — live immediately"}
    </button>
  );
}
