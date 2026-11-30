/** Answers for the two optional waitlist questions (must match the check constraints in the waitlist migration). */
export const AI_USE_OPTIONS = [
  { value: "claude", label: "Claude" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "other", label: "Andere KI" },
  { value: "none", label: "Keine KI" },
] as const;

export const CURRENT_APP_OPTIONS = [
  { value: "none", label: "Keine" },
  { value: "myfitnesspal", label: "MyFitnessPal" },
  { value: "yazio", label: "Yazio" },
  { value: "fddb", label: "FDDB" },
  { value: "macrofactor", label: "MacroFactor" },
  { value: "cronometer", label: "Cronometer" },
  { value: "fitia", label: "Fitia" },
  { value: "other", label: "Andere" },
] as const;

const aiValues: readonly string[] = AI_USE_OPTIONS.map((o) => o.value);
const appValues: readonly string[] = CURRENT_APP_OPTIONS.map((o) => o.value);

/** Keeps only known answers; anything else (or empty) becomes null. */
export function cleanAnswers(aiUse: unknown, currentApp: unknown) {
  return {
    aiUse: typeof aiUse === "string" && aiValues.includes(aiUse) ? aiUse : null,
    currentApp: typeof currentApp === "string" && appValues.includes(currentApp) ? currentApp : null,
  };
}
