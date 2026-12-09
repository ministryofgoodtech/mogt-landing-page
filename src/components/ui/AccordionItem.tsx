"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";

type AccordionItemProps = {
  id: string;
  question: string;
  answer: string;
};

export function AccordionItem({ id, question, answer }: AccordionItemProps) {
  const [open, setOpen] = useState(false);
  const reactId = useId();
  const buttonId = `${id}-button-${reactId}`;
  const panelId = `${id}-panel-${reactId}`;

  return (
    <div className="border-b border-line">
      <h3>
        <button
          id={buttonId}
          type="button"
          className="desktop-unpad flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 px-page py-[1.125rem] text-left text-[1.0625rem] leading-[1.35] font-semibold text-ink touch-manipulation lg:min-h-14 lg:py-6 lg:text-[1.125rem] lg:hover:text-clay"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
        >
          <span className="min-w-0 flex-1 text-balance">{question}</span>
          {open ? (
            <Minus className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <Plus className="size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          )}
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        data-open={open ? "true" : "false"}
        className="accordion-panel"
        inert={open ? undefined : true}
      >
        <div className="overflow-hidden">
          <p className="desktop-unpad max-w-3xl px-page pb-5 text-[0.9375rem] leading-[1.55] font-normal text-muted lg:max-w-[42rem] lg:pb-6 lg:text-base lg:leading-[1.65]">{answer}</p>
        </div>
      </div>
    </div>
  );
}
