/** Claves del navegador que NO son progreso de juego (sesión, perfil elegido). */
export const PROFILE_KEY = "lg-profile";
export function isProgressKey(key: string) {
  return !key.startsWith("sb-") && key !== PROFILE_KEY && !key.startsWith("lovable");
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
