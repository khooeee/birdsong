export type AnnotationTool = "pen" | "arrow" | "rect" | "text" | "redact" | "crop";

/** The annotation tools in toolbar order, with the single key that picks each. */
export const ANNOTATION_TOOLS: { id: AnnotationTool; label: string; key: string }[] = [
  { id: "pen", label: "Pen", key: "p" },
  { id: "arrow", label: "Arrow", key: "a" },
  { id: "rect", label: "Box", key: "b" },
  { id: "text", label: "Text", key: "t" },
  { id: "redact", label: "Redact", key: "r" },
  { id: "crop", label: "Crop", key: "c" },
];
