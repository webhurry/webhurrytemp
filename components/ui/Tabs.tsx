"use client";

import React, { useId, useRef } from "react";
import { cn } from "@/lib/utils";

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
}

export interface TabsProps<T extends string = string> {
  ariaLabel: string;
  tabs: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
}

export function Tabs<T extends string = string>({
  ariaLabel,
  tabs,
  activeId,
  onChange,
  className,
}: TabsProps<T>) {
  const baseId = useId();
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = tabs.length - 1;
    else return;

    e.preventDefault();
    const nextTab = tabs[nextIndex];
    onChange(nextTab.id);
    buttonRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex flex-wrap items-center gap-1 border-b border-[var(--color-border-soft)]",
        className
      )}
    >
      {tabs.map((tab, idx) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            id={`${baseId}-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              "relative shrink-0 px-3 py-2 text-xs sm:px-4 sm:py-2.5 sm:text-sm font-semibold whitespace-nowrap cursor-pointer wh-transition rounded-t-[8px]",
              selected
                ? "text-[var(--color-royal-blue)] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-[var(--color-electric-blue)]"
                : "text-[var(--color-text-muted)] hover:text-[var(--color-navy)] hover:bg-[var(--color-bg-light)]"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
