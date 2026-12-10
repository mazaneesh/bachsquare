/** FNV-1a, 32 bit, over the UTF-8 bytes of the string. */
export function fnv1a32(text: string): number {
  const bytes = new TextEncoder().encode(text);
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** Provisional catalogue number, 1 to 1128, from the trimmed and lowercased company name. */
export function catalogueNumber(companyName: string): number {
  return (fnv1a32(companyName.trim().toLowerCase()) % 1128) + 1;
}
