export const PROFILE_KEY = "lg-profile";
// Explicitly exclude credentials, password gates, and unrelated browser storage.
export function isProgressKey(key: string) {
  return /^(lucia-(sticker|archivo|day|roulette|seek|busca|claw|couple|questions|photodates|jigsaw|moments)|lg-game-|lg-block-blast-92(?:-best)?$|soleao-v3$|mochi-romantico-v2$|cl_deluxe_)/.test(key);
}
export function snapshotProgress(storage: Storage) {
  const out: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && isProgressKey(key)) out[key] = storage.getItem(key) ?? "";
  }
  return out;
}
export function clearProgress(storage: Storage) {
  Object.keys(snapshotProgress(storage)).forEach(k => storage.removeItem(k));
}
export function progressChanges(before: Record<string, string>, after: Record<string, string>) {
  const patch: Record<string, string | null> = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (isProgressKey(key) && before[key] !== after[key]) patch[key] = after[key] ?? null;
  }
  return patch;
}
export function mergeProgress(before: Record<string, string>, patch: Record<string, string | null>) {
  const result = { ...before };
  for (const [key, value] of Object.entries(patch)) {
    if (!isProgressKey(key)) continue;
    if (value === null) delete result[key]; else result[key] = value;
  }
  return result;
}
