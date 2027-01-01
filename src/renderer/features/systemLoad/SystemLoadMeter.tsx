import { createPortal } from "react-dom";
import { useAnchoredPopover } from "../shortcuts/useAnchoredPopover";
import { SystemLoadPopover } from "./SystemLoadPopover";
import { useSystemLoad } from "./useSystemLoad";
import "./systemLoad.css";

/** CPU and memory use of the computer whose sessions the rail lists. Click for which sessions use it. */
export function SystemLoadMeter({ onSelect }: { onSelect: (sessionId: string) => void }) {
  const load = useSystemLoad();
  const { pos, open, buttonRef, popoverRef, toggle, close } = useAnchoredPopover();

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
        onClick={toggle}
      >
        <span className="load-value" data-level={cpu.level} data-widest="CPU 100%">CPU {cpu.percent}%</span>
        <span className="load-value" data-level={memory.level} data-widest="Mem 100%">Mem {memory.percent}%</span>
      </button>
      {pos && createPortal(
        <SystemLoadPopover ref={popoverRef} load={load} style={pos} onSelect={(sessionId) => {
          close();
          onSelect(sessionId);
        }} />,
        document.body,
      )}
    </>
  );
}
