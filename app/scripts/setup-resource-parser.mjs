import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rename, unlink } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const release = "https://repo.maven.apache.org/maven2/org/apache/tika/tika-app/3.4.0/tika-app-3.4.0.jar";
const expectedHash = "023e7cd72f8e07a44e8dd49a168b5ae44ad9eaf1d4178319803c35057becad7b21f3cbcb35df5f7f5df1e111322c7a3bab077d122e5790d0c4ff7d6a30857e81";
const directory = new URL("../.resource-parser/", import.meta.url);
const jar = new URL("tika-app.jar", directory);

async function checksum(file) {
  const hash = createHash("sha512");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

if (await checksum(jar).catch((error) => {
  if (error.code === "ENOENT") return null;
  throw error;
}) !== expectedHash) {
  await mkdir(directory, { recursive: true });
  const part = new URL(`tika-${randomUUID()}.part`, directory);
  try {
    const response = await fetch(release, { signal: AbortSignal.timeout(120_000), redirect: "error" });
    if (!response.ok || !response.body) throw new Error(`La descarga falló con HTTP ${response.status}.`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(part, { flags: "wx" }));
    if (await checksum(part) !== expectedHash) throw new Error("La descarga no coincide con la suma SHA-512 de Apache Tika.");
    await rename(part, jar);
  } finally {
    await unlink(part).catch(() => {});
  }
}

console.log("Lector de documentos listo.");
