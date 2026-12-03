"use client";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Fires anonymous aggregate GA4 usage events scoped strictly to tool slug/category.
 * Never logs filenames, file sizes, passwords, or file contents.
 */
export function trackToolEvent(
  action: "tool_opened" | "tool_completed" | "tool_failed" | "workflow_completed",
  params: { tool_slug?: string; category?: string; step_count?: number }
): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", action, {
    tool_slug: params.tool_slug,
    category: params.category,
    step_count: params.step_count,
  });
}
