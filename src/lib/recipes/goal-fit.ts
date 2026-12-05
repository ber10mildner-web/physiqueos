/**
 * "Passt zu deinem Ziel": does one serving fit the user's daily targets as a main meal?
 * Pure rule of thumb, no AI: a main meal should leave room for the rest of the day
 * (at most 40 % of the daily calories) and bring a fair share of the protein target
 * (at least 25 %, i.e. roughly one of four protein-rich meals).
 */
export const GOAL_MAX_KCAL_SHARE = 0.4;
export const GOAL_MIN_PROTEIN_SHARE = 0.25;

export interface GoalTargetsLite {
  energy_kcal: number;
  protein_g: number;
}

export function fitsGoal(perServing: { energy_kcal?: number; protein_g?: number }, goal: GoalTargetsLite | null): boolean {
  if (!goal || !(goal.energy_kcal > 0) || !(goal.protein_g > 0)) return false;
  const kcal = perServing.energy_kcal;
  const protein = perServing.protein_g;
  if (kcal === undefined || protein === undefined || kcal <= 0) return false;
  return kcal <= goal.energy_kcal * GOAL_MAX_KCAL_SHARE && protein >= goal.protein_g * GOAL_MIN_PROTEIN_SHARE;
}

/** Numbers for the explanation text: the limits in kcal and grams for this user. */
export function goalLimits(goal: GoalTargetsLite): { kcal: number; protein: number } {
  return { kcal: Math.round(goal.energy_kcal * GOAL_MAX_KCAL_SHARE), protein: Math.round(goal.protein_g * GOAL_MIN_PROTEIN_SHARE) };
}
