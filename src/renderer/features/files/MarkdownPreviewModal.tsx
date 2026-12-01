import { MarkdownDialog } from "../markdown/MarkdownDialog";
import { useAppliedTheme } from "../theme/useAppliedTheme";
import { GithubMarkdown } from "./GithubMarkdown";
import "./markdownPreview.css";

interface Props {
  path: string;
  text: string;
  onClose: () => void;
}

/** Full-screen-ish dialog that renders a file the way GitHub's Preview tab does. */
export function MarkdownPreviewModal({ path, text, onClose }: Props) {
  const theme = useAppliedTheme();
  const name = path.replace(/^.*[\\/]/, "") || path;

  return (
    <MarkdownDialog
      className="markdown-preview-modal"
      label={`Markdown preview: ${name}`}
      heading={<h2 className="markdown-preview-title" title={path}>{name}</h2>}
      closeLabel="Close markdown preview"
      onClose={onClose}
    >
      <div className="markdown-preview-scroll">
        <GithubMarkdown text={text} theme={theme} />
      </div>
    </MarkdownDialog>
  );
}
