import { execFile } from "node:child_process";
import { access, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { resourceExtension } from "./resource-formats";
import { openResource, readPlainText, ResourceNotText } from "./resources";

const run = promisify(execFile);
const jar = path.join(/* turbopackIgnore: true */ process.cwd(), ".resource-parser", "tika-app.jar");
const MAX_EXTRACTED_CHARS = 400_000;
let extractionQueue: Promise<void> = Promise.resolve();

export class ResourceExtractionError extends Error {}

async function extractDocument(bytes: Buffer, extension: string, signal: AbortSignal) {
  await access(jar).catch(() => {
    throw new ResourceExtractionError("El lector de documentos todavía no está instalado en el servidor.");
  });
  const folder = await mkdtemp(path.join(tmpdir(), "mycelium-resource-"));
  const file = path.join(folder, `documento.${extension}`);
  try {
    await writeFile(file, bytes);
    const extraction = extractionQueue.then(() => run("java", [
      "-Xmx256m", "-Djava.awt.headless=true", "-jar", jar, "-t", "--encoding=UTF-8", file,
    ], { cwd: folder, windowsHide: true, timeout: 30_000, maxBuffer: 2_000_000, signal }));
    extractionQueue = extraction.then(() => {}, () => {});
    const { stdout } = await extraction;
    return { text: stdout, limited: false };
  } catch (error) {
    const failure = error as NodeJS.ErrnoException & { stdout?: string };
    if (failure.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER" && failure.stdout) {
      return { text: failure.stdout, limited: true };
    }
    if (failure.code === "ENOENT") {
      throw new ResourceExtractionError("El servidor necesita Java para leer este formato.");
    }
    throw new ResourceExtractionError("No se pudo extraer texto del documento. Puede estar dañado o protegido.");
  } finally {
    await rm(folder, { recursive: true, force: true }).catch(() => {});
  }
}

export async function readResourceForAgent(id: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const opened = await openResource(id);
  if (!opened) return null;
  const { resource, body } = opened;
  const extension = resourceExtension(resource.name);
  if (!extension) {
    await body.cancel();
    throw new ResourceExtractionError("El formato de este recurso no es compatible.");
  }

  const bytes = Buffer.from(await new Response(body).arrayBuffer());
  let extracted: { text: string; limited: boolean };
  if (extension === "txt" || extension === "md" || extension === "markdown") {
    try {
      extracted = { text: readPlainText(bytes).text, limited: false };
    } catch (error) {
      if (!(error instanceof ResourceNotText)) throw error;
      throw new ResourceExtractionError(error.message);
    }
  } else {
    extracted = await extractDocument(bytes, extension, signal);
  }

  const text = extracted.text.trim();
  if (!text) throw new ResourceExtractionError("El documento no tiene texto extraíble. Puede contener únicamente imágenes.");
  return { resource, text: text.slice(0, MAX_EXTRACTED_CHARS), limited: extracted.limited || text.length > MAX_EXTRACTED_CHARS };
}
