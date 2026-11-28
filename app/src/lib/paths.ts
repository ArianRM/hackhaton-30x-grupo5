import path from "node:path";

export const BRAIN_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.BRAIN_DIR ?? path.join(process.cwd(), "..", "brain"),
);

/** Today's date (ISO). MYCELIUM_TODAY pins it so the sample story stays coherent in a demo. */
export const todayIso = () => process.env.MYCELIUM_TODAY ?? new Date().toISOString().slice(0, 10);
