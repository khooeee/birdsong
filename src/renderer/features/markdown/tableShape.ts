import type { ExtraProps } from "react-markdown";

type HastNode = NonNullable<ExtraProps["node"]>;

/** Body rows and columns of a GFM table from its hast `table` node. */
export function tableShape(node: ExtraProps["node"]): { rows: number; columns: number } {
  const sections = elements(node, ["thead", "tbody"]);
  const rows = sections.filter((section) => section.tagName === "tbody").flatMap((body) => elements(body, ["tr"]));
  const firstRow = sections.flatMap((section) => elements(section, ["tr"]))[0];
  return { rows: rows.length, columns: Math.max(1, elements(firstRow, ["th", "td"]).length) };
}

function elements(node: HastNode | undefined, tags: string[]): HastNode[] {
  return (node?.children ?? []).filter(
    (child): child is HastNode => child.type === "element" && tags.includes(child.tagName),
  );
}
