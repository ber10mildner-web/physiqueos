"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getRecipeIdea } from "@/lib/recipes/catalog";
import { requireUser } from "@/lib/auth";
import { deleteRecipe, listRecipes, logRecipeEntry, saveRecipe, saveRecipeIdea, setRecipeCookedWeight, updateRecipeFlags, type RecipeInput } from "@/lib/data/recipes";

export async function saveRecipeAction(input: RecipeInput) {
  const res = await saveRecipe(input, await requireUser());
  if (res.ok) revalidatePath("/nutrition", "layout");
  return res;
}

export async function logRecipe(recipeId: string, amountG: number, meal: string, date: string) {
  const res = await logRecipeEntry({ recipeId, amount_g: amountG, meal, date }, await requireUser());
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

export async function setRecipeFlags(id: string, flags: { is_favorite?: boolean; archived?: boolean }) {
  const res = await updateRecipeFlags(id, flags, await requireUser());
  if (res.ok) revalidatePath("/nutrition", "layout");
  return res;
}

export async function deleteRecipeAction(id: string) {
  const res = await deleteRecipe(id, await requireUser());
  if (res.ok) revalidatePath("/nutrition", "layout");
  return res;
}

/** Copies a bundled recipe idea (optionally scaled to a number of servings) into the user's own recipes and opens it there. */
export async function adoptRecipeIdeaAction(slug: string, servings?: number) {
  const ctx = await requireUser();
  const { t, locale } = await getI18n();
  const idea = getRecipeIdea(slug, locale, servings);
  if (!idea) return { ok: false as const, error: "not_found" };
  const res = await saveRecipeIdea(idea, `${t.recipeIdeas.adoptNote} · ${t.recipeIdeas.source}`, ctx);
  if (!res.ok) return res;
  revalidatePath("/nutrition", "layout");
  redirect(`/nutrition/recipes/${res.id}`);
}

/**
 * "Gekocht & gegessen": saves the idea as the user's recipe (if it is not one yet),
 * optionally with the weighed finished dish, and logs the eaten portion in one step.
 */
export async function cookIdeaAction(input: { slug: string; servings: number; eatenG: number; meal: string; date: string; potG?: number | null }) {
  const ctx = await requireUser();
  const { t, locale } = await getI18n();
  const idea = getRecipeIdea(input.slug, locale, input.servings);
  if (!idea) return { ok: false as const, error: "not_found" };
  if (!(input.eatenG > 0) || input.eatenG > 5000) return { ok: false as const, error: "invalid" };
  const potG = input.potG && input.potG > 0 ? input.potG : null;

  const existing = (await listRecipes({}, ctx)).find((r) => r.name.trim().toLowerCase() === idea.name.toLowerCase());
  let recipeId: string;
  if (existing) {
    recipeId = existing.id;
    if (potG) {
      // The weighed pot belongs to the servings cooked now; the stored recipe may be sized differently.
      const storedRaw = existing.ingredients.reduce((s, i) => s + i.amount_g, 0);
      const cookedRaw = idea.ingredients.reduce((s, i) => s + i.amount_g, 0);
      const res = await setRecipeCookedWeight(existing.id, (potG * storedRaw) / cookedRaw, ctx);
      if (!res.ok) return res;
    }
  } else {
    const res = await saveRecipeIdea({ ...idea, cookedWeightG: potG ?? idea.cookedWeightG }, `${t.recipeIdeas.adoptNote} · ${t.recipeIdeas.source}`, ctx);
    if (!res.ok) return res;
    recipeId = res.id;
  }
  const logged = await logRecipeEntry({ recipeId, amount_g: input.eatenG, meal: input.meal, date: input.date }, ctx);
  if (!logged.ok) return logged;
  revalidatePath("/", "layout");
  return { ok: true as const, recipeId };
}
