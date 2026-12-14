import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  getAdSenseClient,
  hasMarketingConsent,
  isAdBlockedPath,
  pushAdSlot,
  syncAdSenseConsent,
} from "@/lib/adsense";

type AdSenseSlotProps = {
  /** AdSense ad unit slot ID (from AdSense UI). */
  slot?: string;
  format?: "auto" | "rectangle" | "horizontal" | "vertical";
  className?: string;
  /** Visible label for policy clarity — never encourage clicks. */
  label?: string;
};

/**
 * In-content AdSense unit. Renders nothing until publisher ID + marketing consent
 * are present, and never on legal/auth/admin routes.
 */
export function AdSenseSlot({
  slot,
  format = "auto",
  className = "",
  label = "Advertisement",
}: AdSenseSlotProps) {
  const { pathname } = useLocation();
  const pushed = useRef(false);
  const client = getAdSenseClient();
  const slotId =
    slot ||
    (typeof import.meta !== "undefined"
      ? (import.meta as { env?: { VITE_ADSENSE_SLOT?: string } }).env?.VITE_ADSENSE_SLOT
      : undefined);
  const allowed =
    Boolean(client) &&
    Boolean(slotId) &&
    hasMarketingConsent() &&
    !isAdBlockedPath(pathname);

  useEffect(() => {
    if (!allowed || !client) return;
    syncAdSenseConsent(true);
    if (pushed.current) return;
    pushed.current = true;
    const t = window.setTimeout(() => pushAdSlot(), 50);
    return () => window.clearTimeout(t);
  }, [allowed, client, pathname, slotId]);

  if (!allowed || !client || !slotId) return null;

  return (
    <aside
      className={`my-8 overflow-hidden rounded-lg border border-border/60 bg-muted/20 p-3 ${className}`}
      aria-label={label}
    >
      <p className="mb-2 text-center text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
