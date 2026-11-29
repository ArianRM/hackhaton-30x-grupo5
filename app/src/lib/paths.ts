import path from "node:path";
import fs from "node:fs";
import { PITCH_DEMO, PITCH_TODAY } from "./pitch-config";

// Vercel can execute a traced function from the app folder or the repository root.
// In the pitch, never let a legacy BRAIN_DIR setting select the team's original data.
const folder=PITCH_DEMO?"brain-pitch":"brain";
const candidates=[
  PITCH_DEMO?undefined:process.env.BRAIN_DIR,
  path.join(/*turbopackIgnore: true*/ process.cwd(),"..",folder),
  path.join(/*turbopackIgnore: true*/ process.cwd(),folder),
].filter((p):p is string=>!!p);
export const BRAIN_DIR = path.resolve(
  /*turbopackIgnore: true*/ candidates.find(p=>fs.existsSync(path.join(/*turbopackIgnore: true*/ p,"CLAUDE.md")))??candidates[0],
);

/** Today's date (ISO). MYCELIUM_TODAY pins it so the sample story stays coherent in a demo. */
export const todayIso = () => process.env.MYCELIUM_TODAY ?? (PITCH_DEMO ? PITCH_TODAY : new Date().toISOString().slice(0, 10));
