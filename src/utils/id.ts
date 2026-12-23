let sequence = 0;

/**
 * Generates a collision-resistant local identifier with a semantic prefix.
 * Uses timestamp + monotonic counter + random hex segment (no native dependency required).
 */
export function generateId(prefix: string): string {
  const safePrefix = prefix.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (safePrefix.length === 0) {
    throw new Error('ID prefix must contain at least one alphanumeric character.');
  }

  sequence = (sequence + 1) & 0xffff;
  const timestampPart = Date.now().toString(36);
  const sequencePart = sequence.toString(36).padStart(3, '0');
  const randomPart = Math.floor(Math.random() * 0xffffffff)
    .toString(36)
    .padStart(7, '0');

  return `${safePrefix}_${timestampPart}_${sequencePart}_${randomPart}`;
}
