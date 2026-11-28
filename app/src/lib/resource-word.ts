import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { WordParagraph } from "./resource-formats";

const run = promisify(execFile);
const SCRIPT = path.join(/* turbopackIgnore: true */ process.cwd(), "scripts", "resource-word.ps1");
const WORD_REQUIRED = "La edición de .doc requiere Microsoft Word de escritorio en Windows.";
let wordQueue: Promise<void> = Promise.resolve();

export class ResourceWordError extends Error {
  constructor(message: string, readonly status: 400 | 415 | 422 | 503) {
    super(message);
  }
}

async function processDocument(bytes: Buffer, changes?: string) {
  if (process.platform !== "win32") throw new ResourceWordError(WORD_REQUIRED, 503);
  if (!bytes.subarray(0, 8).equals(Buffer.from("d0cf11e0a1b11ae1", "hex"))) {
    throw new ResourceWordError("El archivo no es un documento de Word .doc válido.", 415);
  }

  const folder = await mkdtemp(path.join(tmpdir(), "mycelium-doc-"));
  const input = path.join(folder, "recurso.doc");
  const paragraphs = path.join(folder, "parrafos.json");
  try {
    await writeFile(input, bytes);
    if (changes !== undefined) await writeFile(paragraphs, changes, "utf8");
    const task = wordQueue.then(() => run("powershell.exe", [
      "-NoProfile", "-NonInteractive", "-STA", "-File", SCRIPT,
      changes === undefined ? "read" : "write", input, paragraphs,
    ], { windowsHide: true, timeout: 45_000 }));
    wordQueue = task.then(() => {}, () => {});
    try {
      await task;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code as string | number | undefined;
      if (code === 11) throw new ResourceWordError("No se pudo abrir el .doc. Comprueba que el archivo sea válido y que se pueda abrir sin contraseña.", 415);
      if (code === 12) throw new ResourceWordError("El .doc o el párrafo está protegido contra cambios.", 422);
      if (code === 13) throw new ResourceWordError("Word no pudo guardar el documento.", 422);
      if (code === 10 || code === "ENOENT") throw new ResourceWordError(WORD_REQUIRED, 503);
      throw new ResourceWordError("Word no pudo completar la operación. Inténtalo de nuevo.", 503);
    }
    return await readFile(changes === undefined ? paragraphs : input);
  } finally {
    await rm(folder, { recursive: true, force: true }).catch(() => {});
  }
}

export async function readWordParagraphs(bytes: Buffer): Promise<WordParagraph[]> {
  return JSON.parse((await processDocument(bytes)).toString("utf8")) as WordParagraph[];
}

export async function updateWordParagraphs(bytes: Buffer, body: string): Promise<Buffer> {
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    throw new ResourceWordError("Los cambios del documento no son válidos.", 400);
  }
  if (!Array.isArray(data)) throw new ResourceWordError("Los cambios del documento no son válidos.", 400);

  const indices = new Set<number>();
  const changes = data.map((item) => {
    if (!item || !Number.isSafeInteger(item.index) || item.index <= 0 || indices.has(item.index) || typeof item.text !== "string") {
      throw new ResourceWordError("Los cambios del documento no son válidos.", 400);
    }
    const text = item.text.replace(/\r\n?/g, "\n");
    if (/[\p{Cc}]/u.test(text.replace(/[\n\t]/g, ""))) {
      throw new ResourceWordError("El párrafo contiene caracteres que Word no puede guardar.", 400);
    }
    indices.add(item.index);
    return { index: item.index as number, text };
  });
  return changes.length ? processDocument(bytes, JSON.stringify(changes)) : bytes;
}
