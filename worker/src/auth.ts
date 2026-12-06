// Passwords and session tokens with WebCrypto only, so the Worker and the Bun seed script share this file.
// Passwords: PBKDF2-SHA256, 100k iterations (the Workers runtime maximum), 16-byte salt per user, stored as
// "pbkdf2$<iterations>$<salt b64>$<hash b64>". Sessions: 32 random bytes in the cookie, only SHA-256 in D1.

const ITERATIONS = 100_000;
const enc = new TextEncoder();

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (bytes: Uint8Array) => b64(bytes).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** Constant-time comparison of two byte arrays. */
function same(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(await derive(password, salt, ITERATIONS))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2" || !iter || !salt || !hash) return false;
  return same(await derive(password, unb64(salt), Number(iter)), unb64(hash));
}

/** A new session token for the cookie. */
export const newToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

/** What D1 stores for a token: its SHA-256, hex. */
export async function tokenHash(token: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(token)));
  return [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Rules for a new password: long enough, and not the shared default. */
export function passwordProblem(password: string, defaultPassword?: string): string | null {
  if (password.length < 10) return "Use at least 10 characters.";
  if (password.length > 200) return "Use at most 200 characters.";
  if (defaultPassword && password === defaultPassword) return "Choose a password other than the default one.";
  return null;
}
