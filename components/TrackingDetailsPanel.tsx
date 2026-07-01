"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { refreshOrderTrackingAction } from "@/lib/actions/orders";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

type TrackingDetailsPanelProps = {
  orderId: string;
  trackingNumber?: string | null;
  trackingDetails?: string | null;
  trackingUpdatedAt?: string | null;
  trackingLastError?: string | null;
};

type TrackingState = {
  error?: string;
  success?: string;
  trackingDetails?: string;
  trackingUpdatedAt?: string;
};

const initialState: TrackingState = {};

function formatUpdatedAt(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export function TrackingDetailsPanel({
  orderId,
  trackingNumber,
  trackingDetails,
  trackingUpdatedAt,
  trackingLastError
}: TrackingDetailsPanelProps) {
  const [state, action] = useActionState(refreshOrderTrackingAction.bind(null, orderId), initialState);
  const details = state.trackingDetails || trackingDetails || "";
  const updatedAt = state.trackingUpdatedAt || trackingUpdatedAt || "";
  const trackUrl = trackingNumber ? `https://track.4px.com/#/result/0/${encodeURIComponent(trackingNumber)}` : "";

  return (
    <section className="border border-gold/30 bg-card/70 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="field-label">Tracking Number</p>
          <p className="mt-2 break-words font-mono text-sm font-semibold text-ink">{trackingNumber || "-"}</p>
          {trackUrl ? (
            <a
              href={trackUrl}
              target="_blank"
              className="mt-2 inline-block text-xs font-semibold text-ink underline decoration-gold underline-offset-4"
            >
              Open 4PX tracking page
            </a>
          ) : null}
        </div>
        {trackingNumber ? (
          <form action={action}>
            <SubmitButton variant="fine" pendingLabel="Refreshing..." className="px-4 py-2">
              <RefreshCw size={15} /> Refresh Tracking
            </SubmitButton>
          </form>
        ) : null}
      </div>

      <div className="mt-4">
        <StatusMessage error={state.error || trackingLastError || ""} success={state.success || ""} />
      </div>

      {updatedAt ? (
        <p className="mt-4 text-xs uppercase tracking-[0.14em] text-muted">
          Last refreshed: <span className="font-semibold text-ink">{formatUpdatedAt(updatedAt)}</span>
        </p>
      ) : null}

      {details ? (
        <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap border border-gold/25 bg-paper p-4 text-xs leading-6 text-ink">
          {details}
        </pre>
      ) : trackingNumber ? (
        <p className="mt-4 border border-dashed border-gold/40 bg-paper p-4 text-sm text-muted">
          No tracking details saved yet. Click Refresh Tracking to fetch the latest 4PX details.
        </p>
      ) : null}
    </section>
  );
}
