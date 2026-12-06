export type AnnotationTool = "pen" | "arrow" | "rect" | "fill" | "text" | "crop";

/** The annotation tools in toolbar order, with the single key that picks each. */
export const ANNOTATION_TOOLS: { id: AnnotationTool; label: string; key: string }[] = [
  { id: "pen", label: "Pen", key: "p" },
  { id: "arrow", label: "Arrow", key: "a" },
  { id: "rect", label: "Box", key: "b" },
  { id: "fill", label: "Fill", key: "f" },
  { id: "text", label: "Text", key: "t" },
  { id: "crop", label: "Crop", key: "c" },
];
