"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelExpiredOrderAction } from "@/lib/actions/orders";

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export function OrderPaymentCountdown({ orderId, expiresAt }: { orderId: string; expiresAt: string }) {
  const router = useRouter();
  const didExpire = useRef(false);
  const [, startTransition] = useTransition();
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, new Date(expiresAt).getTime() - Date.now())
  );

  useEffect(() => {
    function tick() {
      const next = Math.max(0, new Date(expiresAt).getTime() - Date.now());
      setRemainingMs(next);

      if (next <= 0 && !didExpire.current) {
        didExpire.current = true;
        startTransition(async () => {
          await cancelExpiredOrderAction(orderId);
          router.refresh();
        });
      }
    }

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, orderId, router]);

  return (
    <p className="text-xs uppercase tracking-[0.14em] text-muted">
      Payment time left: <span className="font-semibold text-ink">{formatRemaining(remainingMs)}</span>
    </p>
  );
}
