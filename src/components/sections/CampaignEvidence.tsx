"use client";

import { useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";

const MIN_SCALE = 1;
const MAX_SCALE = 3;

type EvidenceImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

export function CampaignEvidence({ image }: { image: EvidenceImage }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const scrollYRef = useRef(0);
  const close = useCallback(() => setOpen(false), []);
  const openDialog = useCallback(() => {
    scrollYRef.current = window.scrollY;
    setOpen(true);
  }, []);

  return (
    <figure className="relative mt-3 sm:mt-4">
      <button
        ref={triggerRef}
        type="button"
        className="group relative block w-full cursor-pointer overflow-hidden rounded-[1.15rem] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A5CEB]"
        aria-label="Expand Google Ads campaign evidence"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openDialog}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          width={image.width}
          height={image.height}
          alt=""
          className="block h-auto w-full transition-[filter] duration-200 group-hover:brightness-95 motion-reduce:transition-none"
        />
        <span className="pointer-events-none absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-[#01081A]/75 text-white" aria-hidden="true">
          <svg viewBox="0 0 16 16" className="size-3.5">
            <path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
      </button>
      {open ? <EvidenceDialog image={image} onClose={close} triggerRef={triggerRef} scrollYRef={scrollYRef} /> : null}
    </figure>
  );
}

function EvidenceDialog({
  image,
  onClose,
  triggerRef,
  scrollYRef,
}: {
  image: EvidenceImage;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  scrollYRef: RefObject<number>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFrameRef = useRef(0);
  const titleId = useId();
  const scaleRef = useRef(1);
  const [scale, setScale] = useState(1);

  const applyScale = useCallback((next: number) => {
    const scroller = scrollerRef.current;
    const previous = scaleRef.current;
    const clamped = clampScale(next);
    if (!scroller || previous === clamped) {
      scaleRef.current = clamped;
      setScale(clamped);
      return;
    }
    const anchorX = scroller.scrollLeft + scroller.clientWidth / 2;
    const anchorY = scroller.scrollTop + scroller.clientHeight / 2;
    const ratio = clamped / previous;
    scaleRef.current = clamped;
    setScale(clamped);
    requestAnimationFrame(() => {
      scroller.scrollLeft = anchorX * ratio - scroller.clientWidth / 2;
      scroller.scrollTop = anchorY * ratio - scroller.clientHeight / 2;
    });
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    if (!dialog) return;
    cancelAnimationFrame(restoreFrameRef.current);
    const scrollY = scrollYRef.current;
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();

    const { style } = document.body;
    const previous = {
      position: style.position,
      top: style.top,
      left: style.left,
      right: style.right,
      width: style.width,
    };
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.left = "0";
    style.right = "0";
    style.width = "100%";

    const onDialogClose = () => onClose();
    dialog.addEventListener("close", onDialogClose);

    return () => {
      dialog.removeEventListener("close", onDialogClose);
      // A deferred close event must not reach the listener from a later effect run.
      dialog.addEventListener("close", (event) => event.stopImmediatePropagation(), { once: true });
      const root = document.documentElement;
      const previousScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      style.position = previous.position;
      style.top = previous.top;
      style.left = previous.left;
      style.right = previous.right;
      style.width = previous.width;
      window.scrollTo({ top: scrollY, left: 0, behavior: "auto" });
      if (dialog.open) dialog.close();
      trigger?.focus({ preventScroll: true });
      root.style.scrollBehavior = previousScrollBehavior;
      restoreFrameRef.current = requestAnimationFrame(() => {
        root.style.scrollBehavior = "auto";
        window.scrollTo({ top: scrollY, left: 0, behavior: "auto" });
        root.style.scrollBehavior = previousScrollBehavior;
      });
    };
  }, [onClose, scrollYRef, triggerRef]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const frame = requestAnimationFrame(() => {
      scroller.scrollLeft = 0;
      scroller.scrollTop = 0;
    });

    let startDistance = 0;
    let startScale = 1;

    const distance = (touches: TouchList) => {
      const [a, b] = [touches[0], touches[1]];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        startDistance = distance(event.touches);
        startScale = scaleRef.current;
      }
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 2 && startDistance > 0) {
        event.preventDefault();
        applyScale(startScale * (distance(event.touches) / startDistance));
      }
    };

    const onTouchEnd = () => {
      startDistance = 0;
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      applyScale(scaleRef.current * (event.deltaY > 0 ? 0.9 : 1.1));
    };

    scroller.addEventListener("touchstart", onTouchStart, { passive: true });
    scroller.addEventListener("touchmove", onTouchMove, { passive: false });
    scroller.addEventListener("touchend", onTouchEnd);
    scroller.addEventListener("touchcancel", onTouchEnd);
    scroller.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("touchstart", onTouchStart);
      scroller.removeEventListener("touchmove", onTouchMove);
      scroller.removeEventListener("touchend", onTouchEnd);
      scroller.removeEventListener("touchcancel", onTouchEnd);
      scroller.removeEventListener("wheel", onWheel);
    };
  }, [applyScale]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-0 z-[80] m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-[#01081A]/88"
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="flex h-full flex-col bg-[#01081A]/88">
        <div className="flex items-center justify-end px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button
            ref={closeRef}
            type="button"
            className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-ink"
            onClick={onClose}
          >
            Close
          </button>
        </div>
        <h2 id={titleId} className="sr-only">
          Google Ads campaign evidence
        </h2>
        <div
          ref={scrollerRef}
          data-evidence-stage
          className="flex min-h-0 flex-1 touch-pan-x touch-pan-y overflow-auto overscroll-contain"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <div className="m-auto flex-none px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" onClick={(event) => event.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.src}
              width={image.width}
              height={image.height}
              alt={image.alt}
              draggable={false}
              style={{ width: Math.round(image.width * scale), maxWidth: "none", height: "auto" }}
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
