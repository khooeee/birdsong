import { useState, type ComponentPropsWithoutRef } from "react";
import type { ExtraProps } from "react-markdown";
import { CheckIcon } from "../copy/CheckIcon";
import { CopyIcon } from "../copy/CopyIcon";
import { EventActionButton } from "../copy/EventActionButton";
import { useCopiedFlash } from "../copy/useCopiedFlash";
import { codeBlockText } from "./codeBlockText";
import { MermaidDiagram } from "./MermaidDiagram";
import { mermaidSource } from "./mermaidSource";
import { useMermaidSvg } from "./useMermaidSvg";
import { WrapIcon } from "./WrapIcon";

/** Fenced code block with wrap and copy icons; copies the rendered code text, not the fence.
    A ```mermaid fence shows as a diagram once it parses; the copy icon still copies its source. */
export function MarkdownCodeBlock({ node, ...props }: ComponentPropsWithoutRef<"pre"> & ExtraProps) {
  const [copied, copy] = useCopiedFlash();
  const [wrap, setWrap] = useState(false);
  const diagramSource = mermaidSource(node);
  const diagramSvg = useMermaidSvg(diagramSource);

  return (
    <div className={`markdown-code-block${wrap ? " wrapping" : ""}`}>
      {diagramSvg ? <MermaidDiagram svg={diagramSvg} /> : <pre {...props} />}
      <div className="markdown-code-actions">
        {diagramSvg ? null : (
          <EventActionButton
            label={wrap ? "Disable wrap" : "Enable wrap"}
            className={`markdown-code-wrap${wrap ? " on" : ""}`}
            pressed={wrap}
            onAction={() => setWrap((on) => !on)}
          >
            <WrapIcon />
          </EventActionButton>
        )}
        <EventActionButton
          label={copied ? "Copied" : "Copy Code"}
          className={`markdown-code-copy${copied ? " copied" : ""}`}
          onAction={(event) =>
            copy(diagramSource ?? codeBlockText(event.currentTarget.closest(".markdown-code-block")))
          }
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </EventActionButton>
      </div>
    </div>
  );
}
