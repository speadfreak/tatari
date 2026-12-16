"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { ActionForm } from "./action-form";
import { selfCheckInAction } from "@/actions/work-manager";

/**
 * Worker self check-in. Approximate location is requested ONLY when the
 * worker explicitly opts in via the checkbox — the device coordinates are
 * rounded server-side to a ~1km cell and the exact fix is never stored.
 */
export function CheckInForm({ projectId, crewMemberId, disabled }: { projectId: string; crewMemberId: string; disabled?: boolean }) {
  const [useLocation, setUseLocation] = React.useState(false);
  const [coords, setCoords] = React.useState<{ lat: number; lng: number } | null>(null);
  const [locError, setLocError] = React.useState<string | null>(null);

  function grabLocation() {
    if (!("geolocation" in navigator)) {
      setLocError("Location is not available on this device.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocError(null);
      },
      () => setLocError("Could not read location — check-in still works without it."),
      { timeout: 8000 },
    );
  }

  return (
    <div>
      <ActionForm action={selfCheckInAction} className="space-y-2" successText="Checked in — your foreman can see it.">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="crewMemberId" value={crewMemberId} />
        <input type="hidden" name="lat" value={coords?.lat ?? ""} />
        <input type="hidden" name="lng" value={coords?.lng ?? ""} />
        <label className="flex items-start gap-2 text-xs text-muted">
          <input
            type="checkbox"
            name="geoConsent"
            checked={useLocation}
            onChange={(e) => {
              setUseLocation(e.target.checked);
              if (e.target.checked) grabLocation();
              else setCoords(null);
            }}
            className="mt-0.5 size-4 accent-[var(--gold)]"
          />
          Use my approximate location to confirm I&apos;m on site (optional, rounded to ~1 km)
        </label>
        {useLocation && (
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <MapPin className="size-3" aria-hidden="true" />
            {coords ? "Location captured (approximate only)." : locError ?? "Waiting for location…"}
          </p>
        )}
        <button
          type="submit"
          disabled={disabled}
          className="w-full rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-[#171105] disabled:opacity-40"
        >
          Check in
        </button>
      </ActionForm>
    </div>
  );
}
