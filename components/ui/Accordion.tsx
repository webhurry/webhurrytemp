"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AccordionItemData {
  question: string;
  answer: string;
}

function AccordionItem({
  item,
  defaultOpen = false,
  headingLevel = "h3",
}: {
  item: AccordionItemData;
  defaultOpen?: boolean;
  headingLevel?: "h2" | "h3" | "h4";
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    if (open) {
      el.removeAttribute("hidden");
    } else {
      el.setAttribute("hidden", "until-found");
    }
  }, [open]);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onBeforeMatch = () => setOpen(true);
    el.addEventListener("beforematch", onBeforeMatch);
    return () => el.removeEventListener("beforematch", onBeforeMatch);
  }, []);

  const Heading = headingLevel;

  return (
    <div className="rounded-[12px] border border-[var(--color-border-soft)] bg-white">
      <Heading className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-[var(--color-navy)] hover:bg-[var(--color-bg-light)] rounded-[12px] cursor-pointer wh-transition"
        >
          <span>{item.question}</span>
          <ChevronDown
            className={cn(
              "h-5 w-5 shrink-0 text-[var(--color-electric-blue)] wh-transition",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
      </Heading>
      <div ref={panelRef} id={panelId} hidden={defaultOpen ? undefined : true}>
        <div className="border-t border-[var(--color-border-soft)] px-5 py-4 text-sm leading-relaxed text-[var(--color-text-muted)]">
          {item.answer}
        </div>
      </div>
    </div>
  );
}

export function Accordion({
  items,
  headingLevel = "h3",
  defaultOpenFirst = true,
  className,
}: {
  items: AccordionItemData[];
  headingLevel?: "h2" | "h3" | "h4";
  defaultOpenFirst?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item, idx) => (
        <AccordionItem
          key={item.question}
          item={item}
          defaultOpen={defaultOpenFirst && idx === 0}
          headingLevel={headingLevel}
        />
      ))}
    </div>
  );
}
