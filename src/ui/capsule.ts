type Rect = { left: number; right: number; top: number; bottom: number };
/** SDK 与 measureInWindow 均为窗口逻辑点。只收窄与右侧胶囊相交的本行标题或操作区。 */
export function capsuleRightInset(row: Rect, capsule?: Rect | null, gap = 8) {
  if (
    !capsule ||
    ![row, capsule].every(
      r =>
        [r.left, r.top, r.right, r.bottom].every(Number.isFinite) &&
        r.right > r.left &&
        r.bottom > r.top,
    )
  )
    return 0;
  if (
    row.top >= capsule.bottom + gap ||
    row.bottom <= capsule.top - gap ||
    row.left >= capsule.right + gap ||
    row.right <= capsule.left - gap
  )
    return 0;
  return Math.min(row.right - row.left, row.right - capsule.left + gap);
}
