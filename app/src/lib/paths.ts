import fs from "node:fs";
import path from "node:path";

// brain/ lives next to app/ in the repo. Locally the server runs from app/; on Vercel the function's working
// directory can differ, so take the first candidate that really contains brain/CLAUDE.md.
const candidates = [
  process.env.BRAIN_DIR,
  path.join(/*turbopackIgnore: true*/ process.cwd(), "..", "brain"),
  path.join(/*turbopackIgnore: true*/ process.cwd(), "brain"),
].filter((c): c is string => !!c);

export const BRAIN_DIR = path.resolve(
  /*turbopackIgnore: true*/ candidates.find((c) => fs.existsSync(path.join(c, "CLAUDE.md"))) ?? candidates[0],
);

/** Vercel functions have a read-only file system except /tmp. */
export const ON_VERCEL = !!process.env.VERCEL;

/**
 * Where the team's changes are written (estado.json, corrections). Locally that is brain/ itself.
 * On Vercel it is /tmp: it works, but it is per instance and is lost on redeploy (use a database for real use).
 */
export const WRITABLE_BRAIN_DIR = ON_VERCEL ? "/tmp/mycelium-brain" : BRAIN_DIR;

/** Today's date (ISO). MYCELIUM_TODAY pins it so the sample story stays coherent in a demo. */
export const todayIso = () => process.env.MYCELIUM_TODAY ?? new Date().toISOString().slice(0, 10);
