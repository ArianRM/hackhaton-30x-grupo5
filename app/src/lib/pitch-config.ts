// Build-time opt-in: the team backend and its original dataset stay unchanged.
export const PITCH_DEMO = process.env.NEXT_PUBLIC_PITCH_DEMO === "1";
export const PREDECESSOR = PITCH_DEMO ? "Marina" : "Laura";
export const DEFAULT_EMPLOYEE = PITCH_DEMO ? "Laura" : "Sofía";
export const PITCH_TODAY = "2026-11-30";
export const PITCH_MEETING = "2026-12-01";
