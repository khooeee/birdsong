/** What is still wrong with the PR, such as "3 open comments and failed checks". */
export function checksAndCommentsProblems(open: number, failed: boolean): string {
  const comments = open ? `${open} open ${open === 1 ? "comment" : "comments"}` : "";
  return [comments, failed ? "failed checks" : ""].filter(Boolean).join(" and ");
}
