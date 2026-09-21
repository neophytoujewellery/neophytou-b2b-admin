// Signed-cookie sessions using Web Crypto (runs in Edge middleware + Node routes).

export const COOKIE = "neo_session";
const SECRET = process.env.DASHBOARD_SECRET || "dev-secret-change-me";
const enc = new TextEncoder();

export type Session = { sub: number; email: string; exp: number };

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64url(new Uint8Array(sig));
}

export async function sign(payload: Session): Promise<string> {
  const data = b64url(enc.encode(JSON.stringify(payload)));
  return `${data}.${await hmac(data)}`;
}

export async function verify(token?: string): Promise<Session | null> {
  if (!token) return null;
  const [data, mac] = token.split(".");
  if (!data || !mac) return null;
  if ((await hmac(data)) !== mac) return null;
  try {
    const p = JSON.parse(atob(data.replace(/-/g, "+").replace(/_/g, "/"))) as Session;
    return p.exp && p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}