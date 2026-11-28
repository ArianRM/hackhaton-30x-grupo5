// Shared team state that the whole team sees: approved messages, reactivated opportunities,
// reassigned commitments and confirmed briefs. Stored in brain/memoria/estado.json so that
// the handoff is visible to everyone (and readable by the agent).
import fs from "node:fs/promises";
import path from "node:path";
import { BRAIN_DIR, WRITABLE_BRAIN_DIR } from "./paths";

export type Efecto = "reactivar" | "reasignar" | "ninguno";

export type Enviado = {
  id: string;
  cliente: string;
  para: string;
  canal: string;
  texto: string;
  fecha: string; // ISO datetime
  por: string;
  efecto: Efecto;
};

export type Reasignado = {
  cliente: string;
  pendiente: string; // text (or a distinctive part) of the original commitment
  de: string;
  quien: string;
  due?: string;
  fecha: string;
  por: string;
};

export type Ficha = { cliente: string; correcto: boolean; nota?: string; fecha: string; por: string };

export type Estado = {
  enviados: Enviado[];
  reactivados: Record<string, { fecha: string; por: string }>;
  reasignados: Reasignado[];
  fichas: Ficha[];
};

// Written where the server can write (brain/ locally, /tmp on Vercel); read from there first, then from brain/.
const FILE = path.join(WRITABLE_BRAIN_DIR, "memoria", "estado.json");
const SEED = path.join(BRAIN_DIR, "memoria", "estado.json");
const EMPTY: Estado = { enviados: [], reactivados: {}, reasignados: [], fichas: [] };

export async function readEstado(): Promise<Estado> {
  try {
    const raw = await fs.readFile(FILE, "utf8").catch(() => fs.readFile(SEED, "utf8"));
    const v = JSON.parse(raw) as Partial<Estado>;
    return {
      enviados: Array.isArray(v.enviados) ? v.enviados : [],
      reactivados: v.reactivados && typeof v.reactivados === "object" ? v.reactivados : {},
      reasignados: Array.isArray(v.reasignados) ? v.reasignados : [],
      fichas: Array.isArray(v.fichas) ? v.fichas : [],
    };
  } catch {
    return structuredClone(EMPTY);
  }
}

// Serialize writes inside this process so two quick clicks don't lose an update.
let queue: Promise<unknown> = Promise.resolve();

export function updateEstado(fn: (e: Estado) => void): Promise<Estado> {
  const run = queue.then(async () => {
    const e = await readEstado();
    fn(e);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(e, null, 2) + "\n", "utf8");
    return e;
  });
  queue = run.catch(() => {});
  return run;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** The reassignment that applies to a commitment line, if any (latest wins). */
export function reassignmentFor(e: Estado, cliente: string, linea: string): Reasignado | undefined {
  const l = norm(linea);
  return [...e.reasignados].reverse().find((r) => norm(r.cliente) === norm(cliente) && r.pendiente.trim() && l.includes(norm(r.pendiente)));
}

export const sameClient = (a: string, b: string) => norm(a) === norm(b);
