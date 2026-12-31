import type { CSSProperties, Ref } from "react";
import { formatBytes } from "../../../shared/formatBytes";
import type { SystemLoad } from "../../../shared/systemLoad";
import { firstLine } from "../sessions/firstLine";
import "../settings/menus.css";

/** What uses the computer's CPU and memory: sessions, busiest first, then Birdsong and everything else. */
export function SystemLoadPopover({ ref, load, style, onSelect }: {
  ref: Ref<HTMLDivElement>;
  load: SystemLoad;
  style: CSSProperties;
  onSelect: (sessionId: string) => void;
}) {
  const { cpu, memory, rows } = load;
  return (
    <div ref={ref} className="settings-menu load-popover" role="dialog" aria-label="CPU and memory use" style={style}>
      <div className="load-row load-total">
        <span className="load-title">{formatBytes(memory.usedBytes)} of {formatBytes(memory.totalBytes)} memory</span>
        <span className="load-value" data-level={cpu.level}>CPU {cpu.percent}%</span>
        <span className="load-value" data-level={memory.level}>Mem {memory.percent}%</span>
      </div>
      <div className="context-separator" role="separator" />
      {rows.map(({ kind, sessionId, title, cpuPercent, memoryBytes }) => {
        const cells = (
          <>
            <span className="load-title">{firstLine(title)}</span>
            <span>{cpuPercent}%</span>
            <span>{formatBytes(memoryBytes)}</span>
          </>
        );
        return sessionId ? (
          <button key={sessionId} type="button" className="settings-item load-row"
            data-tooltip={title} data-tooltip-if-cut=".load-title" data-tooltip-side="right"
            onClick={() => onSelect(sessionId)}>
            {cells}
          </button>
        ) : <div key={kind} className="load-row load-rest">{cells}</div>;
      })}
    </div>
  );
}
