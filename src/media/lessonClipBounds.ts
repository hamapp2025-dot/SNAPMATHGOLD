export function clipBoundaryAction(currentTime: number, start: number, end?: number): 'none' | 'rewind' | 'complete' | 'invalid' {
  if (end === undefined) return 'none';
  if (![currentTime, start, end].every(Number.isFinite) || start < 0 || end <= start) return 'invalid';
  if (currentTime >= end - 0.05) return 'complete';
  if (currentTime < start - 0.25) return 'rewind';
  return 'none';
}
