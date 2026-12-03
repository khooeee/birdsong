/** The id after `id` in `order`, else the one before, else null (not found or nothing left). */
export function neighborInOrder(order: readonly string[], id: string): string | null {
  const index = order.indexOf(id);
  if (index < 0) return null;
  return order[index + 1] ?? order[index - 1] ?? null;
}
