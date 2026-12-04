import React from "react";

/**
 * AdSense-ready reserved container that prevents CLS and remains visually/structurally
 * distinct from functional controls, upload dropzones, and download buttons.
 */
export function AdSlot({
  slotId,
  position,
}: {
  slotId: string;
  position: "top" | "bottom";
}) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
  const resolvedSlot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_ID?.trim() || slotId;

  return (
    <aside
      aria-label={`Advertisement (${position})`}
      data-ad-slot={resolvedSlot}
      className="my-6 flex min-h-[96px] w-full flex-col items-center justify-center rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-4 py-3 text-center"
    >
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-navy)]/80">
        Advertisement
      </span>
      {adsenseClient ? (
        <ins
          className="adsbygoogle block w-full"
          style={{ display: "block", minHeight: "72px" }}
          data-ad-client={adsenseClient}
          data-ad-slot={resolvedSlot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <p className="mt-1 text-xs text-[var(--color-navy)]/75">
          Reserved ad space (96px min-height · zero layout shift · separated from tool controls)
        </p>
      )}
    </aside>
  );
}
