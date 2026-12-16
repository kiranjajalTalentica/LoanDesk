export function maskPan(pan: string): string {
  if (!pan || pan.length !== 10) {
    return pan;
  }

  return `${pan.substring(0, 2)}XXXXXX${pan.substring(8)}`;
}