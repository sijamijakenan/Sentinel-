/** Optional passphrase protection for backup files: PBKDF2-SHA-256 (600k) and AES-256-GCM. */
const b64 = (b: Uint8Array) => { let s = ""; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const un = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function key(pass: string, salt: Uint8Array<ArrayBuffer>) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 600_000, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function seal(text: string, pass: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pass, salt), new TextEncoder().encode(text)));
  return JSON.stringify({ app: "SENTINEL", sealed: 1, salt: b64(salt), iv: b64(iv), data: b64(data) });
}
export async function unseal(text: string, pass: string): Promise<string> {
  const j = JSON.parse(text) as { salt: string; iv: string; data: string };
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: un(j.iv) }, await key(pass, un(j.salt)), un(j.data)));
}
