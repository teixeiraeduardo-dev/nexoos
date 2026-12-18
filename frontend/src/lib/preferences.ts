/** Preferências de interface deste dispositivo. Falhas de armazenamento não interrompem o app. */
export function readPreference(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
export function savePreference(key: string, value: string): void {
  try { window.localStorage.setItem(key, value); } catch { /* Armazenamento indisponível. */ }
}
