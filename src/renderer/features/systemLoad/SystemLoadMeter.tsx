import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { listenForMenuDismiss } from "../shortcuts/listenForMenuDismiss";
import { SystemLoadPopover } from "./SystemLoadPopover";
import { useSystemLoad } from "./useSystemLoad";
import "./systemLoad.css";

/** CPU and memory use of the computer whose sessions the rail lists. Click for which sessions use it. */
export function SystemLoadMeter({ onSelect }: { onSelect: (sessionId: string) => void }) {
  const load = useSystemLoad();
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    window.addEventListener("resize", close);
    const stopListening = listenForMenuDismiss([buttonRef, popoverRef], (byEscape) => {
      close();
      if (byEscape) buttonRef.current?.focus();
    });
    return () => {
      window.removeEventListener("resize", close);
      stopListening();
    };
  }, [open]);

  if (!load) return null;
  const { cpu, memory } = load;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="load-meter"
        aria-label={`CPU ${cpu.percent}%, memory ${memory.percent}%`}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-tooltip="Show what is using CPU and memory"
        onClick={(event) => {
          const { left, bottom } = event.currentTarget.getBoundingClientRect();
          setPos(open ? null : { left, top: bottom + 4 });
        }}
      >
        <span className="load-value" data-level={cpu.level} data-widest="CPU 100%">CPU {cpu.percent}%</span>
        <span className="load-value" data-level={memory.level} data-widest="Mem 100%">Mem {memory.percent}%</span>
      </button>
      {pos && createPortal(
        <SystemLoadPopover ref={popoverRef} load={load} style={pos} onSelect={(sessionId) => {
          setPos(null);
          onSelect(sessionId);
        }} />,
        document.body,
      )}
    </>
  );
}
