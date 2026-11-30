/** The word a user types to confirm deleting their account (German or English, any case). */
export const DELETE_WORDS = ["LÖSCHEN", "DELETE"] as const;

export function isDeleteConfirmation(input: string) {
  const word = input.trim().toLocaleUpperCase("de-DE");
  return (DELETE_WORDS as readonly string[]).includes(word);
}
