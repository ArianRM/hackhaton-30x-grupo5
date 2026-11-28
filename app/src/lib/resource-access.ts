import { createHmac, timingSafeEqual } from "node:crypto";
import { isResourceId } from "./resource-formats";

export function cloudResourceConfig() {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publishable = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !secret || !publishable) return null;
  return { url, secret, publishable };
}

export function resourceStorageMode() {
  if (cloudResourceConfig()) return "supabase";
  if (process.env.VERCEL || process.env.SUPABASE_URL || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_PUBLISHABLE_KEY) return "disabled";
  return "local";
}

export function resourceStorageError() {
  if (resourceStorageMode() === "disabled") {
    return Response.json({ error: "El almacenamiento de Recursos aún no está configurado en el servidor." }, { status: 503 });
  }
  return null;
}

function chatSessionSignature(id: string, secret: string) {
  return createHmac("sha256", secret).update("resources-chat:" + id).digest("base64url");
}

export function signResourceChatSession(id: string) {
  const config = cloudResourceConfig();
  if (!config) return id;
  return id + "." + chatSessionSignature(id, config.secret);
}

export function resumeResourceChatSession(token: string | undefined) {
  const config = cloudResourceConfig();
  if (!config || !token) return token;
  const [id, provided, extra] = token.split(".");
  if (!isResourceId(id) || !provided || !/^[A-Za-z0-9_-]{43}$/.test(provided) || extra !== undefined) return undefined;
  const expected = chatSessionSignature(id, config.secret);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(provided)) ? id : undefined;
}
