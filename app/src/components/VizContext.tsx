"use client";

import { createContext, useContext } from "react";
import type { Estado } from "@/lib/estado";

/** What visual blocks need from the page around them: open a source, the shared state and who is acting. */
export type VizEnv = {
  onOpen: (file: string, cita?: string) => void;
  estado?: Estado | null;
  nombre: string;
  /** Free-text follow-up into the chat (e.g. "Edita el borrador…"). */
  ask?: (prompt: string) => void;
};

export const VizCtx = createContext<VizEnv>({ onOpen: () => {}, nombre: "Sofía" });
export const useViz = () => useContext(VizCtx);
