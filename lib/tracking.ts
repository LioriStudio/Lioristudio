type FourPxTrack = {
  tkDesc?: string | null;
  tkLocation?: string | null;
  tkDateStr?: string | null;
  tkCategoryName?: string | null;
};

type FourPxTrackItem = {
  queryCode?: string | null;
  ctStartName?: string | null;
  ctEndName?: string | null;
  status?: number | null;
  duration?: number | null;
  tracks?: FourPxTrack[] | null;
};

type FourPxResponse = {
  result?: number;
  message?: string;
  data?: FourPxTrackItem[];
};

const FOURPX_TRACK_ENDPOINT = "https://track.4px.com/track/v2/front/listTrackV3";

function statusText(status?: number | null) {
  if (status === 0) return "Alert";
  if (status === 1) return "In transit";
  if (status === 2) return "Delivered";
  return "Unknown";
}

export function trackingUrl(trackingNumber: string) {
  return `https://track.4px.com/#/result/0/${encodeURIComponent(trackingNumber)}`;
}

export function normalizeTrackingNumber(value: string) {
  return value.trim().replace(/\s+/g, "").slice(0, 120);
}

function formatTrackingDetails(item: FourPxTrackItem) {
  const tracks = item.tracks || [];
  const lines = [
    `Tracking Number: ${item.queryCode || ""}`,
    `Status: ${statusText(item.status)}`,
    `Duration: ${item.duration ?? "-"} day(s)`,
    `Start Area: ${item.ctStartName || "-"}`,
    `End Area: ${item.ctEndName || "-"}`,
    ""
  ];

  if (!tracks.length) {
    lines.push("No tracking events found yet.");
  } else {
    for (const track of tracks) {
      const category = track.tkCategoryName ? `${track.tkCategoryName} ` : "";
      const location = track.tkLocation ? `${track.tkLocation} / ` : "";
      const desc = track.tkDesc || "";
      const date = track.tkDateStr || "";
      lines.push(`${category}${location}${desc} ${date}`.trim());
    }
  }

  lines.push("", "=====================================", "Powered by track.4px.com");
  return lines.join("\n");
}

export async function fetchFourPxTrackingDetails(trackingNumber: string) {
  const normalized = normalizeTrackingNumber(trackingNumber);
  if (!normalized) throw new Error("Tracking number is required.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(FOURPX_TRACK_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Liori Studio Order Tracking"
      },
      body: JSON.stringify({
        queryCodes: [normalized],
        language: "en-us",
        translateLanguage: ""
      }),
      signal: controller.signal,
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("4PX tracking service is unavailable. Please try again later.");
    }

    const payload = (await response.json()) as FourPxResponse;
    if (payload.result !== 1) {
      throw new Error(payload.message || "4PX could not return tracking details.");
    }

    const item = payload.data?.[0];
    if (!item) {
      throw new Error("No tracking details found for this number.");
    }

    return formatTrackingDetails(item);
  } finally {
    clearTimeout(timer);
  }
}
