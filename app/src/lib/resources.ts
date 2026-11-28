import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, open, readdir, readFile, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { isEditableResource, isResourceId, MAX_RESOURCE_BYTES, resourceExtension, type Resource, type ResourceDetails } from "./resource-formats";
import { readWordParagraphs, updateWordParagraphs } from "./resource-word";
import { resourceStorageMode } from "./resource-access";
import { listCloudResources, openCloudResource, replaceCloudResource } from "./resource-cloud";

const RESOURCE_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), ".recursos");
const METADATA = "metadata.json";
const CONTENT = "contenido";
const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);
const UTF16_LE_BOM = Buffer.from([0xff, 0xfe]);
const UTF16_BE_BOM = Buffer.from([0xfe, 0xff]);
const activeEdits = new Set<string>();

export class ResourceTooLarge extends Error {}
export class ResourceNotText extends Error {}
export class ResourceEditConflict extends Error {}

function isMissing(error: unknown) {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === "ENOENT";
}

async function readMetadata(directory: string): Promise<Omit<Resource, "size">> {
  return JSON.parse(await readFile(path.join(directory, METADATA), "utf8")) as Omit<Resource, "size">;
}

export async function listResources(): Promise<Resource[]> {
  if (resourceStorageMode() === "supabase") return listCloudResources();
  const entries = await readdir(RESOURCE_DIR, { withFileTypes: true }).catch((error: unknown) => {
    if (isMissing(error)) return [];
    throw error;
  });
  const resources = await Promise.all(
    entries.filter((entry) => entry.isDirectory() && isResourceId(entry.name))
      .map(async (entry) => {
        const directory = path.join(RESOURCE_DIR, entry.name);
        const [metadata, { size }] = await Promise.all([readMetadata(directory), stat(path.join(directory, CONTENT))]);
        return { ...metadata, size };
      }),
  );
  return resources.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function saveResource(name: string, details: ResourceDetails, body: ReadableStream<Uint8Array>): Promise<Resource> {
  const id = randomUUID();
  await mkdir(RESOURCE_DIR, { recursive: true });
  const staging = await mkdtemp(path.join(RESOURCE_DIR, ".carga-"));

  let size = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      size += chunk.length;
      if (size > MAX_RESOURCE_BYTES) {
        callback(new ResourceTooLarge());
        return;
      }
      callback(null, chunk);
    },
  });

  try {
    await pipeline(
      Readable.fromWeb(body as NodeReadableStream<Uint8Array>),
      limit,
      createWriteStream(path.join(staging, CONTENT)),
    );
    const metadata = { id, name, uploadedAt: new Date().toISOString(), details };
    await writeFile(path.join(staging, METADATA), JSON.stringify(metadata));
    // Only completed uploads appear in the list or can be downloaded.
    await rename(staging, path.join(RESOURCE_DIR, id));
    return { ...metadata, size };
  } catch (error) {
    await rm(staging, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

async function openResourceFile(id: string) {
  if (!isResourceId(id)) return null;
  const directory = path.join(RESOURCE_DIR, id);
  try {
    const metadata = await readMetadata(directory);
    const file = await open(path.join(directory, CONTENT), "r");
    return { metadata, file };
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function openResource(id: string) {
  if (resourceStorageMode() === "supabase") return openCloudResource(id);
  const opened = await openResourceFile(id);
  if (!opened) return null;
  const { metadata, file } = opened;
  try {
    // Read the size and stream from the same file, even if an edit replaces it.
    const { size } = await file.stat();
    const body = Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>;
    return { resource: { ...metadata, size }, body };
  } catch (error) {
    await file.close();
    throw error;
  }
}

function decodeText(bytes: Buffer, encoding: string) {
  try {
    const text = new TextDecoder(encoding, { fatal: true, ignoreBOM: true }).decode(bytes);
    if (!text.includes("\0")) return text;
  } catch {
    // A malformed sequence must not be replaced by a character on save.
  }
  throw new ResourceNotText("El contenido debe ser texto válido en UTF-8 o UTF-16 con BOM.");
}

export function readPlainText(bytes: Buffer) {
  const bom = [UTF8_BOM, UTF16_LE_BOM, UTF16_BE_BOM].find((mark) => bytes.subarray(0, mark.length).equals(mark));
  const encoding = bom === UTF16_LE_BOM ? "utf-16le" : bom === UTF16_BE_BOM ? "utf-16be" : "utf-8";
  const text = decodeText(bytes.subarray(bom?.length ?? 0), encoding);
  return { bom, text };
}

function updatePlainText(bytes: Buffer, submitted: string) {
  const { bom, text } = readPlainText(bytes);
  const normalized = submitted.replace(/\r\n?/g, "\n");
  if (normalized === text.replace(/\r\n?/g, "\n")) return bytes;

  const lineEnding = text.includes("\r\n") ? "\r\n" : text.includes("\r") ? "\r" : "\n";
  const updated = normalized.replace(/\n/g, lineEnding);
  const utf16 = bom === UTF16_LE_BOM || bom === UTF16_BE_BOM;
  const contents = Buffer.from(updated, utf16 ? "utf16le" : "utf8");
  if (bom === UTF16_BE_BOM) contents.swap16();
  return bom ? Buffer.concat([bom, contents]) : contents;
}

function editableSnapshot(metadata: Omit<Resource, "size">, bytes: Buffer, objectPath?: string) {
  if (!isEditableResource(metadata.name)) {
    throw new ResourceNotText("Solo se pueden editar archivos TXT, Markdown y DOC.");
  }
  const version = '"' + createHash("sha256").update(bytes).digest("hex") + '"';
  return { metadata, bytes, version, word: resourceExtension(metadata.name) === "doc", objectPath };
}

async function readEditableResource(id: string) {
  if (resourceStorageMode() === "supabase") {
    const opened = await openCloudResource(id);
    if (!opened) return null;
    if (!isEditableResource(opened.resource.name)) {
      await opened.body.cancel();
      throw new ResourceNotText("Solo se pueden editar archivos TXT, Markdown y DOC.");
    }
    const bytes = Buffer.from(await new Response(opened.body).arrayBuffer());
    return editableSnapshot(opened.resource, bytes, opened.objectPath);
  }
  const opened = await openResourceFile(id);
  if (!opened) return null;
  const { metadata, file } = opened;
  try {
    return editableSnapshot(metadata, await file.readFile());
  } finally {
    await file.close();
  }
}

export async function getResourceText(id: string) {
  const current = await readEditableResource(id);
  if (!current) return null;
  if (current.word) {
    return { paragraphs: await readWordParagraphs(current.bytes), version: current.version };
  }
  return { text: readPlainText(current.bytes).text, version: current.version };
}

export async function updateResourceText(id: string, version: string, body: ReadableStream<Uint8Array> | null): Promise<Resource | null> {
  if (activeEdits.has(id)) throw new ResourceEditConflict();
  activeEdits.add(id);
  try {
    const current = await readEditableResource(id);
    if (!current) return null;
    if (current.version !== version) throw new ResourceEditConflict();

    const chunks: Buffer[] = [];
    let size = 0;
    if (body) {
      for await (const chunk of Readable.fromWeb(body as NodeReadableStream<Uint8Array>)) {
        size += chunk.length;
        if (size > MAX_RESOURCE_BYTES) throw new ResourceTooLarge();
        chunks.push(chunk);
      }
    }
    const submitted = decodeText(Buffer.concat(chunks, size), "utf-8");
    const bytes = current.word
      ? await updateWordParagraphs(current.bytes, submitted)
      : updatePlainText(current.bytes, submitted);
    if (bytes.length > MAX_RESOURCE_BYTES) throw new ResourceTooLarge();
    if (bytes === current.bytes) return { ...current.metadata, size: bytes.length };
    if (current.objectPath) {
      return await replaceCloudResource({ ...current.metadata, size: bytes.length }, current.objectPath, bytes);
    }

    const directory = path.join(RESOURCE_DIR, id);
    const pending = path.join(directory, `.edicion-${randomUUID()}`);
    try {
      await writeFile(pending, bytes, { flag: "wx" });
      await rename(pending, path.join(directory, CONTENT));
    } catch (error) {
      await unlink(pending).catch(() => {});
      throw error;
    }
    return { ...current.metadata, size: bytes.length };
  } finally {
    activeEdits.delete(id);
  }
}
