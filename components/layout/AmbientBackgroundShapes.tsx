import React from "react";

/**
 * Subtle eye-comfort geometric background shapes in Webhurry theme blue.
 * Visible to the naked eye across the hero and tool workspace edges without
 * hurting contrast or causing horizontal overflow on mobile screens.
 */
export function AmbientBackgroundShapes() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Top-left soft circle (hero & top form edge) */}
      <div
        className="absolute -left-12 top-6 h-44 w-44 rounded-full sm:left-4 sm:top-4 sm:h-64 sm:w-64 lg:left-[4%] lg:h-72 lg:w-72"
        style={{
          background:
            "radial-gradient(circle at 35% 35%, rgba(8, 123, 250, 0.085) 0%, rgba(66, 173, 251, 0.045) 55%, rgba(66, 173, 251, 0) 78%)",
        }}
      />

      {/* Mid-left rotated rounded diamond (beside hero / form cards) */}
      <div
        className="absolute -left-14 top-56 h-36 w-36 rotate-[28deg] rounded-[28px] sm:left-[2%] sm:top-52 sm:h-52 sm:w-52 sm:rounded-[38px] lg:left-[6%]"
        style={{
          background:
            "linear-gradient(135deg, rgba(7, 59, 250, 0.07) 0%, rgba(8, 123, 250, 0.025) 100%)",
          border: "1px solid rgba(8, 123, 250, 0.06)",
        }}
      />

      {/* Top-right soft rotated diamond + overlapping ring */}
      <div
        className="absolute -right-12 top-8 h-40 w-40 -rotate-[22deg] rounded-[30px] sm:right-[3%] sm:top-10 sm:h-56 sm:w-56 sm:rounded-[40px] lg:right-[7%]"
        style={{
          background:
            "linear-gradient(145deg, rgba(66, 173, 251, 0.09) 0%, rgba(8, 123, 250, 0.025) 100%)",
          border: "1px solid rgba(66, 173, 251, 0.07)",
        }}
      />

      <div
        className="hidden sm:block absolute right-[11%] top-48 h-28 w-28 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(8, 123, 250, 0.07) 0%, rgba(66, 173, 251, 0.015) 70%, transparent 100%)",
        }}
      />

      {/* Lower side shapes framing tool grid / upload forms */}
      <div
        className="hidden md:block absolute left-[3%] top-[52%] h-44 w-44 rounded-full"
        style={{
          background:
            "linear-gradient(160deg, rgba(66, 173, 251, 0.065) 0%, rgba(8, 123, 250, 0.015) 100%)",
        }}
      />

      <div
        className="hidden md:block absolute right-[3%] top-[58%] h-48 w-48 rotate-[18deg] rounded-[36px]"
        style={{
          background:
            "linear-gradient(135deg, rgba(7, 59, 250, 0.06) 0%, rgba(66, 173, 251, 0.02) 100%)",
          border: "1px solid rgba(8, 123, 250, 0.055)",
        }}
      />

      <div
        className="hidden lg:block absolute left-[8%] bottom-20 h-32 w-32 -rotate-[15deg] rounded-[24px]"
        style={{
          background:
            "linear-gradient(125deg, rgba(8, 123, 250, 0.06) 0%, rgba(66, 173, 251, 0.015) 100%)",
        }}
      />
    </div>
  );
}
