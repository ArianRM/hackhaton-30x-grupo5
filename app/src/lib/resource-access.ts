import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { isResourceId } from "./resource-formats";

const COOKIE = "mycelium_recursos";
const SESSION_SECONDS = 12 * 60 * 60;

export function cloudResourceConfig() {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publishable = process.env.SUPABASE_PUBLISHABLE_KEY;
  const password = process.env.RECURSOS_ACCESS_PASSWORD;
  if (!url || !secret || !publishable || !password) return null;
  return { url, secret, publishable, password };
}

export function resourceStorageMode() {
  if (cloudResourceConfig()) return "supabase";
  if (process.env.VERCEL || process.env.SUPABASE_URL || process.env.SUPABASE_SECRET_KEY) return "disabled";
  return "local";
}

function sameSecret(first: string, second: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(first), hash(second));
}

function signature(value: string, config: NonNullable<ReturnType<typeof cloudResourceConfig>>) {
  return createHmac("sha256", config.secret).update(config.password).update("\0").update(value).digest("base64url");
}

export function resourceSignIn(password: string, request: Request) {
  const config = cloudResourceConfig();
  if (!config || !sameSecret(password, config.password)) return null;
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const value = expires + "." + signature("cookie:" + expires, config);
  return resourceCookie(request, value, SESSION_SECONDS);
}

function resourceCookie(request: Request, value: string, seconds: number) {
  const secure = process.env.VERCEL || new URL(request.url).protocol === "https:";
  return COOKIE + "=" + value + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + seconds + (secure ? "; Secure" : "");
}

export function clearResourceAccess(request: Request) {
  return resourceCookie(request, "", 0);
}

export function canAccessResources(request: Request) {
  if (resourceStorageMode() === "local") return true;
  const config = cloudResourceConfig();
  if (!config) return false;
  const token = request.headers.get("cookie")?.split(";").map((entry) => entry.trim())
    .find((entry) => entry.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  const [expires, provided, extra] = token?.split(".") ?? [];
  if (!expires || !provided || extra !== undefined || !/^\d+$/.test(expires) || Number(expires) <= Date.now() / 1000) return false;
  return sameSecret(provided, signature("cookie:" + expires, config));
}

export function resourceAccessError(request: Request) {
  if (resourceStorageMode() === "disabled") {
    return Response.json({ error: "El almacenamiento de Recursos aún no está configurado en el servidor." }, { status: 503 });
  }
  if (!canAccessResources(request)) {
    return Response.json({ error: "Ingresa la clave del equipo para abrir Recursos." }, { status: 401 });
  }
  return null;
}

export function signResourceChatSession(id: string, resourcesAllowed: boolean) {
  const config = cloudResourceConfig();
  if (!config) return id;
  const value = (resourcesAllowed ? "team:" : "public:") + id;
  return id + "." + signature(value, config);
}

export function resumeResourceChatSession(token: string | undefined, resourcesAllowed: boolean) {
  const config = cloudResourceConfig();
  if (!config || !token) return token;
  const [id, provided, extra] = token.split(".");
  if (!isResourceId(id) || !provided || extra !== undefined) return undefined;
  const expected = signResourceChatSession(id, resourcesAllowed);
  return sameSecret(expected, token) ? id : undefined;
}
