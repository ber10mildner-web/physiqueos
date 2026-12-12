import { loadCoach } from "@/lib/coach";
import { loadProgress } from "@/lib/progress-data";
import { upsertWaist } from "@/lib/data/body-goal";
import { GOAL_TYPES, TRAINING_LEVELS, proteinPerKg, type GoalType, type TrainingLevel } from "@/lib/body/goals";
import { patchBodyGoal, saveNutritionTargets, saveProfilePatch, suggestedTargets } from "@/lib/data/profile-setup";
import type { ActivityLevel } from "@/lib/nutrition/energy";
import { deletePlannedSessions, getSportProfile, listPlannedSessions, savePlannedSessions, saveSportProfile } from "@/lib/data/sport";
import {
  INTENSITIES,
  MAX_CUSTOM_SPORTS,
  PLANNED_ACTIVITIES,
  SPORT_TYPES,
  combinedSport,
  daysUntil,
  normalizeCustomSports,
  normalizeSportTypes,
  weeksUntil,
  type PlannedSession,
  type SportType,
} from "@/lib/sport";
import { loadPlanReview, loadSportDay } from "@/lib/sport-data";
import { tipText } from "@/lib/sport/tip-text";
import "server-only";
/**
 * MCP server for Claude. Every tool runs as the user who owns the personal
 * access token; all queries filter by that user's id.
 *
 * Rule for every write tool: nutritional values must come from a database
 * result (search_foods / lookup_barcode) or from a label/recipe the user
 * provided. Claude must never invent them.
 */
import { z } from "zod";
import type { Ctx } from "@/lib/data";
import { getDiary, getFood, getFoodByBarcode, getGoalOn, getPhotos, getProfile, getWeights, searchMyFoods } from "@/lib/data";
import { logFoodEntry, upsertWeight } from "@/lib/data/mutations";
import { addWater, getWater } from "@/lib/data/tracking";
import { getRecipe, listRecipes, logRecipeEntry, saveRecipe, saveRecipeIdea } from "@/lib/data/recipes";
import { ensurePlannedMeals, ensureRoutines } from "@/lib/data/routines";
import { listCardioTemplates } from "@/lib/data/training";
import { workoutMinutes } from "@/lib/training/calc";
import { addCardio, addSet, finishWorkout, getCardio, listCardio, listExercises, listPlans, listWorkouts, rateTraining, setCardioMachine, startWorkout } from "@/lib/data/training";
import { getHealthRange, upsertHealth } from "@/lib/data/health";
import { getMedicationLogs, getSkinRange, listMedications, logMedicationByName, upsertSkin } from "@/lib/data/wellbeing";
import { addToDayNote, getDayNote } from "@/lib/data/day-notes";
import { withKcalEstimates } from "@/lib/cardio";
import { hasMachineData } from "@/lib/training/cardio-kcal";
import { PHOTO_BUCKET } from "@/lib/data";
import { CARDIO_ACTIVITIES, DAY_TAGS, SKIN_AREAS } from "@/lib/data/types";
import { periodSummary } from "@/lib/summary";
import { lookupOffProduct, lookupUsdaFood, searchOffCached, searchUsdaCached } from "@/lib/food-sources/off-cache-store";
import { getBasicFood, isBasicSourceId, searchBasic } from "@/lib/food-sources/basic";
import type { FoodCandidate } from "@/lib/food-sources/types";
import { BARCODE_RE, SourceUnavailableError } from "@/lib/food-sources/types";
import { sourceErrorMessage } from "./source-errors";
import { NUTRIENT_KEYS, NUTRIENTS, sanitizeNutrients } from "@/lib/nutrition/nutrients";
import { sumItems } from "@/lib/nutrition/calc";
import { recipeNutrition } from "@/lib/nutrition/recipe";
import { addDays, isIsoDate, startOfWeek, todayIn } from "@/lib/dates";
import { digestWeekStart } from "@/lib/weekly/digest";
import { RECIPE_TAGS, matchesFilters, recipeInsights } from "@/lib/recipes/insights";
import { getRecipeIdea, ideaIngredients, listRecipeIdeas } from "@/lib/recipes/catalog";
import de from "@/lib/i18n/de";
import { fmt } from "@/lib/i18n";
import { energyMismatch } from "@/lib/nutrition/energy-check";
import { hasSchedule, isDue } from "@/lib/medication-schedule";
import { importDayTotals, importWeights } from "@/lib/data/import";
import { summarizeDates } from "@/lib/import/plan";

export const INSTRUCTIONS = `Visely is the user's personal nutrition, body, training and wellbeing tracker (German/English).
Conventions: dates are YYYY-MM-DD in the user's time zone (Europe/Berlin unless told otherwise). Food nutrients are per 100 g; amounts in grams.
A nutrient missing from a food means "unknown", never zero. Totals report how many entries had data ("entries_with_data").

NEVER invent nutritional values. Use values from search_foods / lookup_barcode results, from the user's own library, or values the user gave you (e.g. a photographed nutrition label). If a food cannot be found, ask the user for the label values.
A food result with "warning" has calories that don't fit its macros (usually a typo in Open Food Facts): tell the user and prefer another match or the corrected value.

Recipe photos: read the ingredient list and amounts, look up each ingredient with search_foods (prefer the user's library, then "basic" for whole/unprocessed foods like fruit, vegetables, rice or eggs, then Open Food Facts for branded products, then USDA for anything else), show the user your matches and amounts, and only then call create_recipe. Ask for the cooked weight of the finished dish if the user knows it.
If an external food database (Open Food Facts or USDA) reports a rate limit (HTTP 429), nothing was saved: don't retry immediately. Wait the retry_after_seconds it gives, or go on right away with matches from "mine"/"basic" or the per-100 g values search_foods already returned, passed as "manual".

Meal photos (a photo of the plate, Visely has no in-app photo AI): name the visible components, estimate raw amounts from the user's eaten weight (fried/cooked foods lose water: say so and account for added fat), look each one up with search_foods, show the user the list clearly marked as an estimate, and log only after they confirm (log_food per component, or create_recipe + log_recipe for a mixed dish). Nutrition label photos: read only printed values per 100 g (convert from per-serving values with the printed serving size) and log them with log_food including the barcode when the user gives one.

Weekly review: call get_period_summary for the last 7 days (and optionally the 7 days before for comparison) and list_progress_photos / get_progress_photo for visual progress. Comment on calories vs goal and vs the estimated daily burn (estimated_burn_kcal, an estimate), protein (also per meal), fibre, micronutrients with enough data, weight trend (7-day average, not single weigh-ins), training volume and records, sleep/recovery, the user's subjective workout ratings (feeling/energy/effort 1-10) and per-exercise feelings (exercise_notes in get_training), skin log and medication intake. Be concrete and honest about missing data.

Routines: the user can set up repeatable cardio (cardio_routines in get_training, e.g. an incline walk on fixed weekdays) and supplements that are logged automatically. Supplements with nutrients appear as diary entries (meal "snack") and count towards the daily totals.

Meals: slots are breakfast, pre_workout, post_workout, lunch, dinner, snack. The user can rename and hide them (get_overview → profile.meal_slots; e.g. "snack" may be called "Supplemente"); use their names when talking to them.

Body goal: get_overview -> coach.body_goal has what the user is after (goal_type: fat_loss = lose fat while keeping muscle, recomp, muscle_gain, maintain), their training level and their own description of their situation (situation_note). Judge progress against that goal, not against the scale alone: in a cut, a falling waist with stable strength is success even when the weight moves slowly. coach.progress is Visely's weekly check-in (weight trend vs. planned pace, waist change, strength change as median best estimated 1RM of the last 2 weeks vs. the 4 weeks before, protein vs. target, last progress photo) with a verdict. When the user tells you their waist measurement, save it with log_waist.

Sport and goal: get_overview -> sport has the user's kinds of sport (types, several possible: gym, endurance = running/cycling/swimming/triathlon, hybrid = strength + endurance, team = team/ball sports, general = general fitness; type = the combination Visely adapts to, e.g. gym + team = hybrid), their own sports (own_sports, e.g. Volleyball: log sessions of these with log_cardio and sport_name), their exact goal in their own words (goal, e.g. "run 50 km within 3 months"), an optional target date with days/weeks left, and extra details (training days, current level, injuries, equipment). When the user asks for a training plan, build it from this together with get_training (what they did so far, records, cardio) and get_period_summary (sleep, HRV, resting pulse, nutrition): week by week until the target date, progress carefully (endurance volume roughly +10 % per week at most, with a lighter week every 3-4 weeks), include rest days and match the training days they gave. Weigh recovery more for endurance and hybrid athletes. Ask for missing details instead of guessing, say that the plan is a suggestion and does not replace a coach or doctor for injuries. When the user tells you their sport, goal or details in chat, offer to save them with set_sport_profile. After the user agrees to a plan, enter it with plan_sessions (one entry per session, rest days as activity "rest"); Visely shows it on the start page, ticks sessions off when matching training is logged and shows plan progress (sport.plan_this_week). To adjust a plan, read get_planned_sessions, then call plan_sessions again for the changed range (it replaces your earlier sessions there).

Sport mode: when get_overview -> profile.nutrition_tracking is false, the user switched off nutrition tracking (only training, body and recovery). Don't ask about meals, calories or macros and leave nutrition out of reviews, unless the user brings it up; logging food is still possible if they ask.

Weekly plan check (usually on Sundays, when the user asks to adjust next week): call get_plan_review (planned vs. done, moved, missed and extra sessions, adherence), then get_period_summary for the same week (sleep, HRV, resting pulse, nutrition) and get_training for the workout ratings and per-exercise feelings. Explain briefly what went to plan and what did not, and look for the reason in the data (bad sleep, low recovery, too much volume, too little time on certain weekdays) instead of blaming the user. Then propose next week: keep what worked, move sessions away from weekdays that were missed repeatedly, repeat or reduce load after a week with many missed sessions instead of progressing, progress carefully after a fully done week, and keep the goal and target date (get_overview -> sport) in view. Show the proposal and only after the user's OK enter it with plan_sessions for next Monday to Sunday (it replaces earlier Claude-planned sessions in that range).

Today: get_overview -> today_guidance has Visely's recovery traffic light (green/yellow/red with the signals behind it) and the rule-based tips the app shows today. Use them when the user asks how hard to train today, and change upcoming planned sessions if recovery stays red for several days (ask first). Endurance, hybrid and team athletes get more carbs and somewhat less protein in Visely's suggested macros than gym users.

Coach: get_overview -> coach has the goal weight, the weight trend as a line through the last 4 weeks of weigh-ins (kg/week), a goal date forecast, the measured maintenance calories (average intake of fully logged days minus the energy stored or lost according to the trend, 7700 kcal per kg) and Visely's calorie suggestion. Use these numbers in reviews instead of computing your own, and mention that they are estimates with the given confidence.

Nutrition goals can differ by weekday (e.g. more calories on cardio days): get_day and get_period_summary report the target that applies to each day.

Cardio machine photos: when the user asks you to read their machine/Stairmaster photos, call list_cardio_photos, look at each with get_cardio_photo, read only values that are visible on the display (time, level, floors, steps, speed, incline, resistance, watts, metres, kcal), and save them with set_cardio_machine_data. Visely then combines them with the Garmin data into a best calorie estimate ("kcal_estimate" in get_training).

Recipe ideas: list_recipe_ideas has simple dishes with tags (protein, fiber, light, skin, iron, omega3, calcium, vitamin_d, vegetarian, vegan) and short learning notes, plus family recipes for the Thermomix (thermomix: true, 4 servings, each step with its setting like "5 Sek. / Stufe 5"). Suggest ones that fit the user's goals (per serving vs. their daily targets) or nutrient gaps; for parents or "what can we cook for the family" suggest the Thermomix ones; airfryer: true marks recipes for an airfryer. add_recipe_idea copies one into their recipes (ask first; servings scales it; cooked_weight_g if they weighed the finished dish), then log_recipe with the grams they ate. Visely cannot send recipes to a Thermomix or Cookidoo (no open API). Say that bioavailability notes are rough rules of thumb.

Setup by voice: new users often send one long voice message or text about themselves (age, height, weight, everyday activity, sport, goal, training days, injuries). Pull everything out of it, show a short list of what you understood and ask only for what is missing. After they agree, save it: set_profile (body data + body goal), log_weight (today's weight), set_sport_profile (sport, goal, target date, details) and finally set_nutrition_targets (without numbers it uses Visely's own calculation; show the targets first). Mention that everything can be changed later in the app under Profil.

Day notes: the user keeps an optional journal per day (day_notes in get_period_summary, day_note in get_day) with tags (sick, pain, poor_sleep, stress, travel, alcohol, eating_out). In reviews, link tagged days to weight (e.g. water after alcohol or eating out), training (skipped or lighter sessions, lower ratings) and nutrition. When the user tells you about something special on a day (illness, pain, little sleep, a changed training plan because of it), offer to save it with log_day_note; it adds to the existing note and never overwrites what the user wrote.

Skin and medication: log_skin and log_medication record what the user tells you. You may point out patterns, but never give medical advice or suggest changing medication; refer to a doctor.

Import from other apps (MyFitnessPal, Cronometer, Lose It, Yazio, FDDB, Fit IA …): the user uploads their export (CSV/ZIP/JSON/PDF or screenshots) to you. Take over only the weight history and the daily nutrition totals, never single foods. Read the file, convert units (lb -> kg: x 0.4536; kJ -> kcal: / 4.184; sodium vs. salt as printed), drop obviously broken rows, then show the user a short summary before writing: date range, number of weigh-ins and days, a few sample rows. After they confirm, call import_weights and import_day_totals with up to 1000 rows per call (several calls for longer histories, never splitting one day across calls). Per-meal totals may be passed with a meal; otherwise each day becomes one entry. Days the user already logged in Visely are skipped and re-imports replace earlier imports, so repeating is safe. Report what was written and skipped. Only use values that are in the file.`;

const date = z.string().refine(isIsoDate, "YYYY-MM-DD");
const meal = z.enum(["breakfast", "pre_workout", "lunch", "post_workout", "dinner", "snack"]);

type Content = { type: "text"; text: string } | { type: "image"; data: string; mimeType: string };
const json = (value: unknown): { content: Content[] } => ({ content: [{ type: "text", text: JSON.stringify(value, null, 1) }] });
const fail = (message: string) => ({ content: [{ type: "text" as const, text: message }], isError: true });


function compactFood(f: FoodCandidate) {
  return {
    food_id: f.id ?? null,
    source: f.source,
    source_id: f.source_id,
    name: f.name,
    brand: f.brand,
    barcode: f.barcode,
    serving_size_g: f.serving_size_g,
    per_100g: Object.fromEntries(Object.entries(f.nutrients).map(([k, v]) => [k, Math.round((v as number) * 100) / 100])),
    ...energyWarning(f),
  };
}

/** Calories that don't fit the macros (typo in the source): tell Claude so it asks the user. */
function energyWarning(f: FoodCandidate): { warning?: string } {
  const m = energyMismatch(f.nutrients);
  return m ? { warning: `energy_kcal ${Math.round(m.stated)} does not match the macros (~${m.fromMacros} kcal per 100 g from protein/carbs/fat). Probably a database error: ask the user before logging, pick another match or log it with the corrected value via manual.` } : {};
}

const nutrientShape = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, z.number().min(0).optional().describe(`${NUTRIENTS[k].unit} per 100 g`)])) as Record<
  (typeof NUTRIENT_KEYS)[number],
  z.ZodOptional<z.ZodNumber>
>;
const manualFood = z.object({
  name: z.string().min(1).max(200),
  brand: z.string().max(200).optional(),
  barcode: z.string().regex(BARCODE_RE).optional(),
  per_100g: z.object(nutrientShape).describe("Values from a label or database result. energy_kcal, protein_g, carbs_g, fat_g are required."),
});

/** Resolves a food reference given by Claude to a candidate with real data. */
type FoodRef = { food_id?: string; barcode?: string; source?: "openfoodfacts" | "usda"; source_id?: string; manual?: z.infer<typeof manualFood> };
async function resolveFood(ref: FoodRef, ctx: Ctx): Promise<FoodCandidate | string> {
  if (ref.food_id) return (await getFood(ref.food_id, ctx)) ?? `food_id ${ref.food_id} not found in the user's library`;
  if (ref.barcode) {
    const own = await getFoodByBarcode(ref.barcode, ctx);
    if (own) return own;
    return (await lookupOffProduct(ref.barcode)) ?? `barcode ${ref.barcode} not found in Open Food Facts`;
  }
  if (ref.source === "openfoodfacts" && ref.source_id) return (await lookupOffProduct(ref.source_id)) ?? `Open Food Facts product ${ref.source_id} not found`;
  if (ref.source === "usda" && ref.source_id && isBasicSourceId(ref.source_id)) {
    return getBasicFood(ref.source_id) ?? `basic food ${ref.source_id} not found`;
  }
  if (ref.source === "usda" && ref.source_id) {
    // Usually cached by the search_foods call that found it, so USDA is not asked again.
    return (await lookupUsdaFood(ref.source_id)) ?? `USDA food ${ref.source_id} not found – pass the food via search_foods result instead`;
  }
  if (ref.manual) {
    return {
      source: "custom",
      source_id: null,
      source_url: null,
      name: ref.manual.name,
      brand: ref.manual.brand ?? null,
      barcode: ref.manual.barcode ?? null,
      serving_size_g: null,
      image_url: null,
      nutrients: sanitizeNutrients(ref.manual.per_100g),
    };
  }
  return "Give one of food_id, barcode, source+source_id or manual";
}

const foodRef = {
  food_id: z.string().uuid().optional().describe("food_id from the user's library (search_foods → mine)"),
  barcode: z.string().regex(BARCODE_RE).optional(),
  source: z.enum(["openfoodfacts", "usda"]).optional(),
  source_id: z.string().optional().describe("source_id from a search_foods result"),
  manual: manualFood.optional().describe("Only with values from a label or the user"),
};

/** Cardio session for Claude: without storage paths, with Visely's calorie estimate. */
function cardioOut(c: Awaited<ReturnType<typeof withKcalEstimates>>[number]) {
  const { machine_photo_path, estimate, ...rest } = c;
  return { ...rest, has_display_photo: Boolean(machine_photo_path), kcal_estimate: estimate?.kcal ?? null, kcal_estimate_sources: estimate?.sources ?? [] };
}

const plannedOut = (p: PlannedSession) => ({ id: p.id, date: p.session_date, activity: p.activity, title: p.title, details: p.details, duration_min: p.duration_min, distance_km: p.distance_km, intensity: p.intensity, source: p.source });

/**
 * Billing is on and the user has no Visely Pro (trial over, no subscription):
 * Claude gets a single tool that says so, instead of a broken connection.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerProRequired(server: any) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://visely.de").replace(/\/$/, "");
  server.registerTool(
    "visely_pro_required",
    {
      title: "visely_pro_required",
      description: "The Visely connection needs Visely Pro. Call this whenever the user asks about their Visely data, and tell them what it says.",
      inputSchema: z.object({}),
    },
    async () =>
      json({
        pro: false,
        message: `The Claude connection is part of Visely Pro. The user's trial has ended or their subscription is no longer active, so Visely data can't be read or logged right now. Nothing is lost: everything stays in the app. They can start Pro at ${site}/settings/abo.`,
        message_de: `Die Claude-Verbindung gehört zu Visely Pro. Die Testphase ist vorbei oder das Abo ist nicht mehr aktiv. Es geht nichts verloren, alles bleibt in der App. Pro gibt es unter ${site}/settings/abo.`,
      }),
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerTools(server: any, ctx: Ctx, canWrite: boolean, timeZone = "Europe/Berlin") {
  const today = () => todayIn(timeZone);
  // Automatic routine entries (cardio templates, daily supplements) are filled in once per request.
  let routines: Promise<number> | null = null;
  const tool = (name: string, description: string, inputSchema: z.ZodObject, handler: (args: never) => Promise<unknown>, write = false) => {
    if (write && !canWrite) return;
    server.registerTool(name, { title: name, description, inputSchema }, async (args: never) => {
      try {
        await (routines ??= ensureRoutines(today(), ctx));
        return await handler(args);
      } catch (e) {
        if (e instanceof SourceUnavailableError) return fail(sourceErrorMessage(e));
        return fail(`Error: ${(e as Error).message}`);
      }
    });
  };

  // ---------- read ----------
  tool(
    "get_overview",
    "Profile, current nutrition goal, latest weight, today's date, the user's sport and exact goal (type, goal text, target date, details), and the coach: body goal (goal type, training level, the user's situation), goal weight with forecast, measured maintenance calories (adaptive TDEE), Visely's calorie suggestion and the weekly progress check-in (weight, waist, strength, protein, photos).",
    z.object({}),
    async () => {
      const [profile, goal, weights, sportDay] = await Promise.all([getProfile(ctx), getGoalOn(today(), ctx), getWeights(addDays(today(), -30), ctx), loadSportDay(today(), ctx)]);
      const sport = sportDay.sport;
      const coach = await loadCoach(today(), ctx, { profile, goalToday: goal });
      const progress = await loadProgress(today(), coach, ctx);
      const r2 = (v: number) => Math.round(v * 100) / 100;
      return json({
        today: today(),
        profile,
        current_goal: goal,
        recent_weights: weights.slice(-10),
        sport: {
          types: sport.sport_types,
          type: sport.sport_type,
          own_sports: sport.custom_sports,
          goal: sport.sport_goal,
          goal_date: sport.sport_goal_date,
          days_left: daysUntil(today(), sport.sport_goal_date),
          weeks_left: weeksUntil(today(), sport.sport_goal_date),
          details: sport.sport_note,
          plan_this_week: sportDay.planWeek,
          next_planned_sessions: sportDay.upcoming.slice(0, 7).map(plannedOut),
          endurance_volume: { this_week: sportDay.volume.thisWeek, last_week: sportDay.volume.lastWeek },
        },
        today_guidance: {
          recovery: sportDay.recovery
            ? { level: sportDay.recovery.level, signals: sportDay.recovery.signals.map((x) => ({ signal: x.key, status: x.status, value: x.value, usual: x.baseline })), note: "Visely's rule-based traffic light (sleep, resting pulse and HRV vs. the user's 4-week baseline, Body Battery, 7-day vs. 4-week training load). A rough guide, not a diagnosis." }
            : null,
          tips_shown_in_app: sportDay.tips.map((x) => tipText(x, de)),
        },
        coach: {
          body_goal: {
            goal_type: coach.goal.goal_type,
            training_level: coach.goal.training_level,
            situation_note: coach.goal.goal_note,
            protein_g_per_kg: coach.goal.goal_type ? proteinPerKg(coach.goal.goal_type) : null,
          },
          progress: {
            verdict: progress.verdict,
            signals: progress.signals.map((x) => ({ signal: x.key, status: x.status, finding: x.msg, ...x.values })),
            waist: progress.waist ? { latest_cm: progress.waist.latest, measured_on: progress.waist.latestDate, change_cm: progress.waist.change, over_days: progress.waist.days } : null,
            strength: progress.strength ? { median_change_pct: progress.strength.changePct, exercises_compared: progress.strength.exercises, stronger: progress.strength.up, weaker: progress.strength.down } : null,
            last_progress_photo: progress.lastPhotoDate,
          },
          goal_weight_kg: coach.goal.goal_weight_kg,
          wanted_pace_kg_per_week: coach.wanted,
          trend_kg_per_week: coach.rate ? r2(coach.rate.kgPerWeek) : null,
          trend_basis: coach.rate ? { weigh_ins: coach.rate.samples, span_days: coach.rate.spanDays } : null,
          smoothed_weight_kg: coach.current === null ? null : r2(coach.current),
          goal_forecast: coach.eta,
          fast_loss_warning: coach.fastLoss
            ? { level: coach.fastLoss.level, trend_kg_per_week: coach.fastLoss.kgPerWeek, pct_body_weight_per_week: coach.fastLoss.pctPerWeek, planned_kg_per_week: coach.fastLoss.plannedKgPerWeek, eat_more_kcal_per_day: coach.fastLoss.extraKcal, note: "Shown in the app: weight falls faster than is good for keeping muscle (over 1 % per week, or 1.5x the plan), sustained over the last 2 weeks." }
            : null,
          measured_tdee: coach.tdee.ok
            ? { kcal: coach.tdee.estimate.tdee, avg_intake_kcal: coach.tdee.estimate.avgIntake, fully_logged_days: coach.tdee.estimate.loggedDays, confidence: coach.tdee.estimate.confidence, from: coach.tdee.estimate.from, to: coach.tdee.estimate.to }
            : { unavailable: coach.tdee.reason, fully_logged_days: coach.tdee.loggedDays, weigh_ins: coach.tdee.weighIns },
          calorie_suggestion: coach.suggestion
            ? { change_kcal_per_day: coach.suggestion.change, new_targets: coach.suggestion.base, new_special_day_targets: coach.suggestion.alt, aims_for_kg_per_week: coach.suggestion.aimKgPerWeek, note: "The user applies this in the app (start page or settings); do not claim it was applied." }
            : null,
        },
      });
    },
  );

  tool("get_day", "All diary entries of one day with totals (per nutrient incl. data coverage), goal, water and the user's day note (tags + text).", z.object({ date: date.optional() }), async ({ date: d }: { date?: string }) => {
    const day = d ?? today();
    await ensurePlannedMeals([day], today(), ctx); // a day ahead already holds its fixed meals, as in the app
    const [entries, goal, water, note] = await Promise.all([getDiary(day, ctx), getGoalOn(day, ctx), getWater(day, ctx), getDayNote(day, ctx)]);
    const totals = sumItems(entries);
    return json({
      date: day,
      goal,
      water_ml: water,
      day_note: note ? { tags: note.tags, note: note.note } : null,
      totals: Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, { value: Math.round(totals[k].value * 10) / 10, unit: NUTRIENTS[k].unit, entries_with_data: `${totals[k].known}/${totals[k].of}` }])),
      entries: entries.map((e) => ({ id: e.id, meal: e.meal, name: e.food_name, brand: e.food_brand, amount_g: e.amount_g, source: e.source, kcal: e.nutrients_per_100g.energy_kcal !== undefined ? Math.round((e.nutrients_per_100g.energy_kcal * e.amount_g) / 100) : null })),
    });
  });

  tool(
    "get_period_summary",
    "Summary for a date range (max 92 days): daily calories/macros/fibre/water, nutrient averages with data coverage, goals, weight with 7-day average, workouts with sets and estimated 1RM, cardio, sleep/HRV, skin, medication and the user's day notes with tags. Use for weekly reviews.",
    z.object({ from: date, to: date }),
    async ({ from, to }: { from: string; to: string }) => {
      if (from > to) return fail("from must be <= to");
      if (addDays(from, 92) < to) return fail("range too long (max 92 days)");
      return json(await periodSummary(from, to, ctx));
    },
  );

  tool("get_weights", "Weight entries (kg) in a range.", z.object({ from: date.optional() }), async ({ from }: { from?: string }) => json(await getWeights(from, ctx)));

  tool("list_progress_photos", "Progress photo metadata (date, pose). Use get_progress_photo to view one.", z.object({}), async () => {
    const photos = await getPhotos(ctx);
    return json(photos.map((p) => ({ id: p.id, taken_on: p.taken_on, pose: p.pose, note: p.note })));
  });

  tool("get_progress_photo", "Returns one progress photo as an image.", z.object({ id: z.string().uuid() }), async ({ id }: { id: string }) => {
    const { data, error } = await ctx.supabase.from("progress_photos").select("storage_path, taken_on, pose").eq("user_id", ctx.userId).eq("id", id).maybeSingle();
    if (error || !data) return fail("photo not found");
    const file = await ctx.supabase.storage.from(PHOTO_BUCKET).download(data.storage_path);
    if (file.error || !file.data) return fail("could not load photo");
    const buf = Buffer.from(await file.data.arrayBuffer());
    return { content: [{ type: "text", text: `Photo ${data.taken_on} (${data.pose})` }, { type: "image", data: buf.toString("base64"), mimeType: file.data.type || "image/jpeg" }] };
  });

  tool(
    "search_foods",
    "Search the user's library, Visely's basic foods (whole/unprocessed foods with German names, USDA SR28 values incl. fibre and vitamins; source \"usda\", source_id \"sr28-…\"), Open Food Facts (branded products, German names) and USDA (generic foods, English names, detailed micronutrients). Values per 100 g. Without sources, USDA is only asked when library and basic foods find fewer than 3 matches (its free quota is small); pass sources [\"usda\"] to ask it anyway.",
    z.object({ query: z.string().min(2).max(100), sources: z.array(z.enum(["mine", "basic", "openfoodfacts", "usda"])).optional() }),
    async ({ query, sources }: { query: string; sources?: string[] }) => {
      const want = (s: string) => !sources || sources.includes(s);
      const basicHits = want("basic") ? searchBasic(query, "de", 6) : [];
      const [mine, off] = await Promise.allSettled([
        want("mine") ? searchMyFoods(query, 10, ctx) : Promise.resolve([]),
        want("openfoodfacts") ? searchOffCached(query, "de", 8) : Promise.resolve([]),
      ]);
      const mineCount = mine.status === "fulfilled" ? mine.value.length : 0;
      const askUsda = sources ? sources.includes("usda") : basicHits.length + mineCount < 3;
      const [usda] = await Promise.allSettled([askUsda ? searchUsdaCached(query, 6) : Promise.resolve([])]);
      const v = (r: PromiseSettledResult<FoodCandidate[]>) => {
        if (r.status === "fulfilled") return r.value.map(compactFood);
        const e = r.reason as Error;
        return e instanceof SourceUnavailableError && e.rateLimited ? `unavailable: rate limit (HTTP 429), retry_after_seconds ${e.retryAfterS ?? 60}` : `unavailable: ${e?.message}`;
      };
      return json({ mine: v(mine), basic: basicHits.map(compactFood), openfoodfacts: v(off), usda: askUsda ? v(usda) : "not asked (enough matches above; pass sources [\"usda\"] to ask)" });
    },
  );

  tool("lookup_barcode", "Look up a product by EAN/UPC barcode (library first, then Open Food Facts).", z.object({ barcode: z.string().regex(BARCODE_RE) }), async ({ barcode }: { barcode: string }) => {
    const own = await getFoodByBarcode(barcode, ctx);
    const f = own ?? (await lookupOffProduct(barcode));
    return f ? json(compactFood(f)) : fail("not found");
  });

  tool("list_recipes", "The user's recipes with nutrition per 100 g of the finished dish.", z.object({}), async () => {
    const recipes = await listRecipes({}, ctx);
    return json(
      recipes.map((r) => {
        const n = recipeNutrition(r.ingredients, r.cooked_weight_g);
        const ins = recipeInsights(r.ingredients, r.cooked_weight_g, r.servings);
        return { recipe_id: r.id, name: r.name, ingredients: r.ingredients.map((i) => `${i.amount_g} g ${i.name}`), total_weight_g: n.totalWeightG, per_100g: n.per100g, unknown_nutrients: n.unknown, partial_nutrients: n.partial, tags: ins.tags, rich_in: ins.richIn.map((x) => x.key) };
      }),
    );
  });

  tool(
    "list_recipe_ideas",
    "Visely's bundled recipe ideas (simple dishes; nutrient values from USDA SR28, never estimated) with filter tags, nutrients per serving and short learning notes (e.g. bioavailability rules of thumb). Optionally filter by tags (all must match). Use it to suggest dishes that fit the user's goals or nutrient gaps; add_recipe_idea copies one into the user's recipes.",
    z.object({ tags: z.array(z.enum(RECIPE_TAGS)).optional(), thermomix: z.boolean().optional().describe("true = only Thermomix family recipes"), family: z.boolean().optional().describe("true = only recipes with at least 4 servings"), airfryer: z.boolean().optional().describe("true = only airfryer recipes") }),
    async ({ tags, thermomix, family, airfryer }: { tags?: string[]; thermomix?: boolean; family?: boolean; airfryer?: boolean }) => {
      const out = listRecipeIdeas("de").flatMap((idea) => {
        if (thermomix && !idea.thermomix) return [];
        if (airfryer && !idea.airfryer) return [];
        if (family && !idea.family) return [];
        const ings = ideaIngredients(idea);
        const ins = recipeInsights(ings, idea.cookedWeightG, idea.servings);
        if (tags?.length && !matchesFilters(ins, tags)) return [];
        const n = recipeNutrition(ings, idea.cookedWeightG);
        const perServing = Object.fromEntries(Object.entries(n.total).map(([k, v]) => [k, Math.round((v / idea.servings) * 10) / 10]));
        return [{
          slug: idea.slug,
          name: idea.name,
          servings: idea.servings,
          serving_weight_g: Math.round(n.totalWeightG / idea.servings),
          ingredients: idea.ingredients.map((i) => `${i.amount_g} g ${i.food.name}`),
          steps: idea.steps.map((st, i) => (idea.stepSettings[i] ? `${st} [${idea.stepSettings[i]}]` : st)),
          thermomix: idea.thermomix,
          airfryer: idea.airfryer,
          family: idea.family,
          estimated_cooked_weight_g: idea.cookedWeightG,
          per_serving: perServing,
          tags: ins.tags,
          rich_in: ins.richIn.map((x) => x.key),
          notes: ins.notes.map((x) => fmt(de.recipeIdeas.notes[x.key], x.vars ?? {})),
        }];
      });
      return json({ ideas: out, note: "Bioavailability notes are rough rules of thumb, not measurements. Omega-3 is not measured; that tag comes from the ingredients. Thermomix settings in [brackets] are for TM5 or newer; the cooked weight is an estimate (water boiling off, juice lost when steaming)." });
    },
  );

  tool(
    "add_recipe_idea",
    "Copy one of Visely's recipe ideas (slug from list_recipe_ideas) into the user's recipes, optionally scaled to a number of servings and with the weighed finished dish. Returns the recipe_id for log_recipe. If a recipe with that name already exists it is returned unchanged. Ask the user first.",
    z.object({ slug: z.string().max(100), servings: z.number().int().min(1).max(12).optional(), cooked_weight_g: z.number().positive().max(50000).optional().describe("weight of the whole finished dish, if the user weighed it") }),
    async ({ slug, servings, cooked_weight_g }: { slug: string; servings?: number; cooked_weight_g?: number }) => {
    const base = getRecipeIdea(slug, "de", servings);
    if (!base) return fail("unknown slug");
    const idea = cooked_weight_g ? { ...base, cookedWeightG: cooked_weight_g } : base;
    const res = await saveRecipeIdea(idea, `${de.recipeIdeas.adoptNote} · ${de.recipeIdeas.source}`, ctx);
    return res.ok ? json({ ok: true, recipe_id: res.id, already_existed: res.existed }) : fail(res.error);
  }, true);

  tool("get_training", "Workouts (with sets) and cardio in a range, plus the exercise library and plans.", z.object({ from: date, to: date }), async ({ from, to }: { from: string; to: string }) => {
    const [workouts, rawCardio, exercises, plans, templates] = await Promise.all([
      listWorkouts({ from, to }, ctx),
      listCardio({ from, to }, ctx),
      listExercises(ctx),
      listPlans(ctx),
      listCardioTemplates(ctx),
    ]);
    const cardio = await withKcalEstimates(rawCardio, ctx);
    const name = new Map(exercises.map((e) => [e.id, e.name_de]));
    return json({
      workouts: workouts.map((w) => ({
        ...w,
        duration_min: workoutMinutes(w.started_at, w.finished_at),
        sets: w.sets.map((s) => ({ exercise: name.get(s.exercise_id), reps: s.reps, weight_kg: s.weight_kg, rpe: s.rpe, warmup: s.is_warmup })),
        exercise_notes: w.exercise_notes.map((n) => ({ exercise: name.get(n.exercise_id), feeling: n.feeling, note: n.note })),
      })),
      cardio: cardio.map(cardioOut),
      cardio_routines: templates.map((t) => ({ name: t.name, activity: t.activity, duration_min: t.duration_min, incline_pct: t.incline_pct, speed_kmh: t.speed_kmh, avg_hr: t.avg_hr, kcal: t.kcal, effort: t.effort, auto_weekdays_iso: t.auto_days })),
      plans: plans.map((p) => ({ name: p.name, planned_weekdays_iso: p.schedule_days, exercises: p.exercises.map((e) => ({ exercise: name.get(e.exercise_id), sets: e.target_sets, reps: `${e.rep_min}-${e.rep_max}` })) })),
      exercise_library: exercises.map((e) => ({ exercise_id: e.id, name: e.name_de, name_en: e.name_en, muscle_group: e.muscle_group, equipment: e.equipment })),
    });
  });

  tool(
    "get_health",
    "Daily sleep score, sleep minutes, resting HR, HRV, body battery, steps, stress; skin log (score 0 = clear … 4 = severe, areas, note); medication/supplement intake and the user's medication list.",
    z.object({ from: date, to: date }),
    async ({ from, to }: { from: string; to: string }) => {
      const [health, skin, meds, medLogs] = await Promise.all([getHealthRange(from, to, ctx), getSkinRange(from, to, ctx), listMedications(ctx), getMedicationLogs(from, to, ctx)]);
      return json({
        daily: health,
        skin,
        medication_list: meds.map((m) => ({
          name: m.name,
          dose: m.dose,
          kind: m.kind,
          ...(m.every_days ? { every_days: m.every_days } : m.auto_days.length ? { auto_weekdays_iso: m.auto_days } : {}),
          ...(m.cycle_on_days && m.cycle_off_days ? { cycle_on_days: m.cycle_on_days, cycle_off_days: m.cycle_off_days, cycle_start: m.schedule_start } : {}),
          ...(hasSchedule(m) ? { due_today: isDue(m, today()) } : {}),
        })),
        medication_taken: medLogs.map((l) => ({ date: l.entry_date, name: l.name, dose: l.dose })),
      });
    },
  );

  tool("list_cardio_photos", "Cardio sessions that have a photo of the machine display, newest first, and whether values were already read.", z.object({ only_unread: z.boolean().default(true) }), async ({ only_unread }: { only_unread: boolean }) => {
    const sessions = (await listCardio({}, ctx)).filter((c) => c.machine_photo_path);
    return json(
      sessions
        .map((c) => ({ cardio_id: c.id, date: c.session_date, activity: c.activity, duration_min: c.duration_min, read: hasMachineData(c) }))
        .filter((c) => !only_unread || !c.read),
    );
  });

  tool("get_cardio_photo", "Returns the machine display photo of a cardio session as an image.", z.object({ cardio_id: z.string().uuid() }), async ({ cardio_id }: { cardio_id: string }) => {
    const c = await getCardio(cardio_id, ctx);
    if (!c?.machine_photo_path) return fail("no photo for this session");
    const file = await ctx.supabase.storage.from(PHOTO_BUCKET).download(c.machine_photo_path);
    if (file.error || !file.data) return fail("could not load photo");
    const buf = Buffer.from(await file.data.arrayBuffer());
    return { content: [{ type: "text", text: `Machine display, ${c.session_date}, ${c.activity}, ${c.duration_min} min` }, { type: "image", data: buf.toString("base64"), mimeType: "image/jpeg" }] };
  });

  // ---------- write ----------
  tool(
    "log_food",
    "Log an amount of a food to the diary. Reference the food by food_id, barcode, source+source_id (from search_foods), or manual label values.",
    z.object({ ...foodRef, amount_g: z.number().positive().max(5000), meal, date: date.optional() }),
    async (a: FoodRef & { amount_g: number; meal: string; date?: string }) => {
      const food = await resolveFood(a, ctx);
      if (typeof food === "string") return fail(food);
      const res = await logFoodEntry({ food, amount_g: a.amount_g, meal: a.meal, date: a.date ?? today() }, ctx);
      return res.ok ? json({ ok: true, logged: `${a.amount_g} g ${food.name}`, kcal: food.nutrients.energy_kcal !== undefined ? Math.round((food.nutrients.energy_kcal * a.amount_g) / 100) : null, ...energyWarning(food) }) : fail(res.error === "incomplete" ? "Food lacks energy/protein/carbs/fat values – ask the user for the label." : res.error);
    },
    true,
  );

  tool(
    "create_recipe",
    "Create a recipe from ingredients (raw amounts). Each ingredient references a food like log_food. Optionally the weight of the finished dish. Returns the recipe's nutrition.",
    z.object({
      name: z.string().min(1).max(200),
      notes: z.string().max(2000).optional(),
      cooked_weight_g: z.number().positive().optional(),
      servings: z.number().positive().optional(),
      ingredients: z.array(z.object({ ...foodRef, amount_g: z.number().positive().max(20000) })).min(1).max(60),
    }),
    async (a: { name: string; notes?: string; cooked_weight_g?: number; servings?: number; ingredients: (FoodRef & { amount_g: number })[] }) => {
      const resolved = [];
      for (const ing of a.ingredients) {
        let food: Awaited<ReturnType<typeof resolveFood>>;
        try {
          food = await resolveFood(ing, ctx);
        } catch (e) {
          if (e instanceof SourceUnavailableError) return fail(sourceErrorMessage(e, `ingredient ${ing.source ?? ""} ${ing.source_id ?? ing.barcode ?? ""}`.replace(/\s+/g, " ").trim()));
          throw e;
        }
        if (typeof food === "string") return fail(`Ingredient: ${food}`);
        if (food.source === "recipe") return fail("Recipes cannot contain recipes");
        resolved.push({ food: { ...food, source: food.source as "openfoodfacts" | "usda" | "custom" }, amount_g: ing.amount_g });
      }
      const res = await saveRecipe({ name: a.name, notes: a.notes, cooked_weight_g: a.cooked_weight_g, servings: a.servings, ingredients: resolved }, ctx);
      if (!res.ok) return fail(res.error.startsWith("incomplete:") ? `Ingredient "${res.error.slice(11)}" lacks energy/macros – ask for label values.` : res.error);
      const recipe = await getRecipe(res.id, ctx);
      const n = recipeNutrition(recipe!.ingredients, recipe!.cooked_weight_g);
      return json({ ok: true, recipe_id: res.id, total_weight_g: n.totalWeightG, per_100g: n.per100g, unknown_nutrients: n.unknown, partial_nutrients: n.partial });
    },
    true,
  );

  tool("log_recipe", "Log an amount (grams of the finished dish) of a saved recipe.", z.object({ recipe_id: z.string().uuid(), amount_g: z.number().positive().max(5000), meal, date: date.optional() }), async (a: { recipe_id: string; amount_g: number; meal: string; date?: string }) => {
    const res = await logRecipeEntry({ recipeId: a.recipe_id, amount_g: a.amount_g, meal: a.meal, date: a.date ?? today() }, ctx);
    return res.ok ? json({ ok: true }) : fail(res.error);
  }, true);

  tool("log_weight", "Log body weight (kg) for a day (replaces that day's value).", z.object({ weight_kg: z.number().min(20).max(400), date: date.optional() }), async (a: { weight_kg: number; date?: string }) => {
    const res = await upsertWeight({ date: a.date ?? today(), weight_kg: a.weight_kg }, ctx);
    return res.ok ? json({ ok: true }) : fail(res.error);
  }, true);

  tool(
    "get_planned_sessions",
    "The user's training plan: planned sessions in a date range (default today to 4 weeks ahead), each with date, activity, title, details, duration, distance and intensity.",
    z.object({ from: date.optional(), to: date.optional() }),
    async ({ from, to }: { from?: string; to?: string }) => {
      const f = from ?? today();
      const t2 = to ?? addDays(f, 28);
      if (f > t2) return fail("from must be <= to");
      if (addDays(f, 400) < t2) return fail("range too long (max 400 days)");
      return json((await listPlannedSessions(f, t2, ctx)).map(plannedOut));
    },
  );

  tool(
    "get_plan_review",
    "Weekly plan check: what was planned in a week (strength plans on their weekdays and planned sessions) against what was actually done. Each planned item has status done (on the day), moved (done one day earlier or later, see done_on), missed or open (today or later) and the actual workout/cardio with minutes and km; extras is training that was not planned (routine cardio is left out). Totals include adherence in % of the items due so far. next_week lists sessions already planned for the week after. Default week: the week ending today on Sundays, otherwise the last complete week.",
    z.object({ week_start: date.optional().describe("Any day of the week to check (Monday to Sunday)") }),
    async ({ week_start }: { week_start?: string }) => {
      const t0 = today();
      const monday = week_start ? startOfWeek(week_start) : digestWeekStart(t0);
      const r = await loadPlanReview(monday, t0, ctx);
      return json({
        week: { from: r.from, to: r.to, complete: r.to < t0 },
        totals: r.totals,
        planned: r.items.map((i) => ({
          date: i.date,
          kind: i.kind === "plan" ? "strength_plan" : "planned_session",
          id: i.id,
          title: i.name,
          activity: i.activity,
          intensity: i.intensity,
          planned_min: i.planned.minutes,
          planned_km: i.planned.km,
          status: i.status,
          done_on: i.doneOn,
          actual: i.actual ? { kind: i.actual.kind, id: i.actual.id, minutes: i.actual.minutes, km: i.actual.km } : null,
        })),
        extras: r.extras,
        next_week: r.nextWeek.map(plannedOut),
      });
    },
  );

  tool(
    "plan_sessions",
    "Enter training plan sessions into Visely (shown on the start page and training page, and ticked off when a matching workout or cardio is logged that day). Show the plan to the user and get their OK first. replace=true (default) first removes earlier Claude-planned sessions in the covered date range, so re-planning never duplicates. Use activity 'rest' for planned rest days. Up to 400 sessions per call.",
    z.object({
      sessions: z
        .array(
          z.object({
            date,
            activity: z.enum(PLANNED_ACTIVITIES),
            title: z.string().min(1).max(120).describe("Short, e.g. 'Lockerer Dauerlauf' or 'Intervalle 6x800 m'"),
            details: z.string().max(1000).optional().describe("How to do it: pace or heart rate zone, warm-up, sets"),
            duration_min: z.number().int().min(0).max(1440).optional(),
            distance_km: z.number().min(0).max(1000).optional(),
            intensity: z.enum(INTENSITIES).optional(),
          }),
        )
        .min(1)
        .max(400),
      replace: z.boolean().optional(),
    }),
    async (a: { sessions: { date: string; activity: PlannedSession["activity"]; title: string; details?: string; duration_min?: number; distance_km?: number; intensity?: PlannedSession["intensity"] }[]; replace?: boolean }) => {
      const res = await savePlannedSessions(a.sessions, { replace: a.replace ?? true, source: "claude" }, ctx);
      return res.ok ? json({ ok: true, saved: res.saved, replaced: res.removed }) : fail(res.error);
    },
    true,
  );

  tool(
    "delete_planned_sessions",
    "Delete planned sessions by id, or all planned sessions in a date range (ask the user first).",
    z.object({ ids: z.array(z.string()).max(400).optional(), from: date.optional(), to: date.optional() }),
    async (a: { ids?: string[]; from?: string; to?: string }) => {
      const res = a.ids?.length ? await deletePlannedSessions({ ids: a.ids }, ctx) : a.from && a.to ? await deletePlannedSessions({ from: a.from, to: a.to }, ctx) : { ok: false as const, error: "give ids or from and to" };
      return res.ok ? json({ ok: true, removed: res.removed }) : fail(res.error);
    },
    true,
  );

  tool(
    "set_sport_profile",
    "Save the user's kinds of sport (several allowed, e.g. gym + team), own sports (e.g. Volleyball), exact goal, optional target date and extra details (only what the user told you; fields left out stay as they are, null clears one). types replaces the whole list; use add_own_sports to add own sports without removing the others.",
    z.object({
      types: z
        .array(z.enum(SPORT_TYPES))
        .max(SPORT_TYPES.length)
        .nullable()
        .optional()
        .describe("All kinds of sport the user does; the app combines them (e.g. gym + team = hybrid)"),
      type: z.enum(SPORT_TYPES).nullable().optional().describe("Deprecated: a single kind of sport, use types"),
      own_sports: z.array(z.string().max(40)).max(MAX_CUSTOM_SPORTS).nullable().optional().describe("The full list of the user's own sports (replaces it)"),
      add_own_sports: z.array(z.string().max(40)).max(MAX_CUSTOM_SPORTS).optional().describe("Own sports to add to the list"),
      goal: z.string().max(300).nullable().optional(),
      goal_date: date.nullable().optional(),
      details: z.string().max(2000).nullable().optional(),
    }),
    async (a: {
      types?: SportType[] | null;
      type?: SportType | null;
      own_sports?: string[] | null;
      add_own_sports?: string[];
      goal?: string | null;
      goal_date?: string | null;
      details?: string | null;
    }) => {
      const cur = await getSportProfile(ctx);
      const types = a.types !== undefined ? (a.types ?? []) : a.type !== undefined ? (a.type ? [a.type] : []) : cur.sport_types;
      const own = normalizeCustomSports([...(a.own_sports === undefined ? cur.custom_sports : (a.own_sports ?? [])), ...(a.add_own_sports ?? [])]);
      const res = await saveSportProfile(
        {
          sport_types: types,
          custom_sports: own,
          sport_goal: a.goal === undefined ? cur.sport_goal : a.goal,
          sport_goal_date: a.goal_date === undefined ? cur.sport_goal_date : a.goal_date,
          sport_note: a.details === undefined ? cur.sport_note : a.details,
        },
        ctx,
      );
      return res.ok ? json({ ok: true, types: normalizeSportTypes(types), combined_type: combinedSport(types), own_sports: own }) : fail(res.error);
    },
    true,
  );

  tool(
    "set_profile",
    "Set up or change the user's profile and body goal, e.g. from a voice message during first setup: body data (name, sex, birth date, height, everyday activity) and body goal (goal type, goal weight, pace, training level, their situation in their own words). Only what the user told you; fields left out stay as they are, null clears one. Show the user what you understood before saving. Afterwards offer set_nutrition_targets.",
    z.object({
      name: z.string().max(80).nullable().optional(),
      sex: z.enum(["male", "female"]).nullable().optional(),
      birth_date: date.nullable().optional().describe("If only the age is known, ask for the birth date or use 1 January of the matching year and say so"),
      height_cm: z.number().min(100).max(250).nullable().optional(),
      activity_level: z.enum(["sedentary", "light", "moderate", "active", "very_active"]).nullable().optional().describe("Everyday activity outside training: sedentary = desk job, light, moderate, active, very_active = physical job"),
      goal_type: z.enum(GOAL_TYPES).nullable().optional().describe("fat_loss = lose fat while keeping muscle, recomp, muscle_gain, maintain"),
      goal_weight_kg: z.number().min(30).max(300).nullable().optional(),
      goal_pace_kg_week: z.number().gt(0).max(1.5).nullable().optional().describe("Only for fat_loss / muscle_gain; null = Visely's recommendation"),
      training_level: z.enum(TRAINING_LEVELS).nullable().optional(),
      situation_note: z.string().max(1000).nullable().optional().describe("The user's own description of their situation"),
    }),
    async (a: {
      name?: string | null; sex?: "male" | "female" | null; birth_date?: string | null; height_cm?: number | null; activity_level?: ActivityLevel | null;
      goal_type?: GoalType | null; goal_weight_kg?: number | null; goal_pace_kg_week?: number | null; training_level?: TrainingLevel | null; situation_note?: string | null;
    }) => {
      const p = await saveProfilePatch({ display_name: a.name, sex: a.sex, birth_date: a.birth_date, height_cm: a.height_cm, activity_level: a.activity_level }, ctx);
      if (!p.ok) return fail(p.error);
      const g = await patchBodyGoal({ goal_type: a.goal_type, goal_weight_kg: a.goal_weight_kg, goal_pace_kg_week: a.goal_pace_kg_week, training_level: a.training_level, goal_note: a.situation_note }, ctx);
      if (!g.ok) return fail(g.error);
      const s = await suggestedTargets(today(), ctx);
      return json({ ok: true, visely_suggested_targets: s.ok ? s : null, missing_for_suggestion: s.ok ? [] : s.missing });
    },
    true,
  );

  tool(
    "set_nutrition_targets",
    "Save daily nutrition targets from today (or valid_from) on; earlier days keep their old targets. Leave out the numbers to use Visely's own calculation from profile, latest weight, body goal and sport (the same as in the app). Show the user the targets and save only after they agree.",
    z.object({
      energy_kcal: z.number().int().min(800).max(8000).optional(),
      protein_g: z.number().int().min(0).max(600).optional(),
      carbs_g: z.number().int().min(0).max(1200).optional(),
      fat_g: z.number().int().min(0).max(400).optional(),
      fiber_g: z.number().int().min(0).max(150).optional(),
      valid_from: date.optional(),
    }),
    async (a: { energy_kcal?: number; protein_g?: number; carbs_g?: number; fat_g?: number; fiber_g?: number; valid_from?: string }) => {
      const given = [a.energy_kcal, a.protein_g, a.carbs_g, a.fat_g, a.fiber_g];
      let targets: { energy_kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number };
      let phase: "cut" | "maintenance" | "lean_bulk" | "custom" = "custom";
      if (given.every((v) => v === undefined)) {
        const s = await suggestedTargets(today(), ctx);
        if (!s.ok) return fail(`Visely can't calculate yet, missing: ${s.missing.join(", ")}. Ask the user and save it with set_profile / log_weight first.`);
        targets = s.targets;
        phase = s.phase;
      } else if (given.some((v) => v === undefined)) {
        return fail("Give all five values (energy_kcal, protein_g, carbs_g, fat_g, fiber_g) or none for Visely's calculation.");
      } else targets = { energy_kcal: a.energy_kcal!, protein_g: a.protein_g!, carbs_g: a.carbs_g!, fat_g: a.fat_g!, fiber_g: a.fiber_g! };
      const res = await saveNutritionTargets({ ...targets, phase, valid_from: a.valid_from ?? today() }, ctx);
      return res.ok ? json({ ok: true, saved: targets, valid_from: a.valid_from ?? today() }) : fail(res.error);
    },
    true,
  );

  tool("log_waist", "Log waist circumference (cm, at belly button height) for a day (replaces that day's value).", z.object({ waist_cm: z.number().min(40).max(200), date: date.optional() }), async (a: { waist_cm: number; date?: string }) => {
    const res = await upsertWaist({ date: a.date ?? today(), waist_cm: a.waist_cm, source: "claude" }, ctx);
    return res.ok ? json({ ok: true }) : fail(res.error);
  }, true);

  tool("log_water", "Add water in ml (negative to correct).", z.object({ amount_ml: z.number().int().min(-5000).max(5000), date: date.optional() }), async (a: { amount_ml: number; date?: string }) => {
    const res = await addWater(a.date ?? today(), a.amount_ml, ctx);
    return res.ok ? json({ ok: true, total_ml: res.total }) : fail(res.error);
  }, true);

  tool(
    "log_cardio",
    "Log a cardio or sport session. For a sport that isn't in the activity list (e.g. volleyball, climbing), give sport_name (activity becomes 'other' and the sport is added to the user's own sports). Use source 'strava'/'garmin' with source_id when importing so repeated imports don't duplicate.",
    z.object({
      date,
      activity: z.enum(CARDIO_ACTIVITIES),
      sport_name: z.string().max(40).optional().describe("Own sport, e.g. 'Volleyball'; prefer the spelling in get_overview -> sport.own_sports"),
      duration_min: z.number().positive(),
      distance_km: z.number().min(0).optional(),
      avg_hr: z.number().int().optional(),
      kcal: z.number().int().optional(),
      notes: z.string().max(1000).optional(),
      source: z.enum(["claude", "strava", "garmin"]).default("claude"),
      source_id: z.string().max(100).optional(),
    }),
    async (a: Parameters<typeof addCardio>[0]) => {
      const res = await addCardio(a, ctx);
      return res.ok ? json({ ok: true }) : fail(res.error);
    },
    true,
  );

  tool(
    "log_health",
    "Log daily health values (e.g. from Garmin Connect screenshots the user sends): sleep_score, sleep_minutes, resting_hr, hrv_ms, body_battery, steps, stress. Only given fields are changed.",
    z.object({
      date,
      sleep_score: z.number().int().min(0).max(100).optional(),
      sleep_minutes: z.number().int().min(0).max(1440).optional(),
      resting_hr: z.number().int().min(20).max(200).optional(),
      hrv_ms: z.number().int().min(0).max(300).optional(),
      body_battery: z.number().int().min(0).max(100).optional(),
      steps: z.number().int().min(0).max(200000).optional(),
      stress: z.number().int().min(0).max(100).optional(),
      source: z.enum(["claude", "garmin"]).default("claude"),
    }),
    async (a: Parameters<typeof upsertHealth>[0]) => {
      const res = await upsertHealth(a, ctx);
      return res.ok ? json({ ok: true }) : fail(res.error);
    },
    true,
  );

  tool(
    "set_cardio_machine_data",
    "Save values from a machine display (read from a photo or told by the user; only values actually shown). Stair climber: level, floors, steps. Treadmill: speed_kmh, incline_pct. Bike/cross trainer: resistance, watts. Rower: meters, watts. Any machine: minutes, kcal. Omitted fields stay unchanged.",
    z.object({
      cardio_id: z.string().uuid(),
      minutes: z.number().positive().max(1440).optional(),
      level: z.number().min(0).max(30).optional(),
      floors: z.number().int().min(0).max(5000).optional(),
      steps: z.number().int().min(0).max(100000).optional(),
      kcal: z.number().int().min(0).max(10000).optional(),
      speed_kmh: z.number().positive().max(40).optional(),
      incline_pct: z.number().min(0).max(40).optional(),
      resistance: z.number().min(0).max(40).optional(),
      watts: z.number().int().min(0).max(2000).optional(),
      meters: z.number().int().min(0).max(100000).optional(),
    }),
    async (a: { cardio_id: string; minutes?: number; level?: number; floors?: number; steps?: number; kcal?: number; speed_kmh?: number; incline_pct?: number; resistance?: number; watts?: number; meters?: number }) => {
      const values = {
        machine_minutes: a.minutes,
        machine_level: a.level,
        machine_floors: a.floors,
        machine_steps: a.steps,
        machine_kcal: a.kcal,
        speed_kmh: a.speed_kmh,
        incline_pct: a.incline_pct,
        machine_resistance: a.resistance,
        machine_watts: a.watts,
        machine_meters: a.meters,
      };
      const res = await setCardioMachine(a.cardio_id, Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)), ctx);
      if (!res.ok) return fail(res.error);
      const c = await getCardio(a.cardio_id, ctx);
      const [withEst] = await withKcalEstimates(c ? [c] : [], ctx);
      return json({ ok: true, kcal_estimate: withEst?.estimate ?? null });
    },
    true,
  );

  tool(
    "rate_training",
    "Save the user's subjective rating of a workout or cardio session: feeling, energy, effort (1-10 each) and a note. Pass workout_id or cardio_id (from get_training).",
    z.object({
      workout_id: z.string().uuid().optional(),
      cardio_id: z.string().uuid().optional(),
      feeling: z.number().int().min(1).max(10).optional(),
      energy: z.number().int().min(1).max(10).optional(),
      effort: z.number().int().min(1).max(10).optional(),
      note: z.string().max(1000).optional(),
    }),
    async (a: { workout_id?: string; cardio_id?: string; feeling?: number; energy?: number; effort?: number; note?: string }) => {
      if (!a.workout_id === !a.cardio_id) return fail("Pass exactly one of workout_id or cardio_id");
      const res = await rateTraining(a.workout_id ? "workout" : "cardio", (a.workout_id ?? a.cardio_id)!, { feeling: a.feeling ?? null, energy: a.energy ?? null, effort: a.effort ?? null, rating_note: a.note ?? null }, ctx);
      return res.ok ? json({ ok: true }) : fail(res.error);
    },
    true,
  );

  tool(
    "log_skin",
    "Log the skin condition for a day (replaces that day's entry). score: 0 clear, 1 a few, 2 some, 3 many, 4 severe.",
    z.object({ date: date.optional(), score: z.number().int().min(0).max(4), areas: z.array(z.enum(SKIN_AREAS)).optional(), note: z.string().max(1000).optional() }),
    async (a: { date?: string; score: number; areas?: (typeof SKIN_AREAS)[number][]; note?: string }) => {
      const res = await upsertSkin({ date: a.date ?? today(), score: a.score, areas: a.areas ?? [], note: a.note ?? null, source: "claude" }, ctx);
      return res.ok ? json({ ok: true }) : fail(res.error);
    },
    true,
  );

  tool(
    "log_day_note",
    "Add to the user's note for a day (journal: illness, pain, little sleep, travel …) and/or add tags. The text is appended to the existing note and tags are merged; set replace=true only when the user asks to rewrite the whole note. Returns the saved note.",
    z.object({ date: date.optional(), note: z.string().max(2000).optional(), tags: z.array(z.enum(DAY_TAGS)).optional(), replace: z.boolean().optional() }),
    async (a: { date?: string; note?: string; tags?: (typeof DAY_TAGS)[number][]; replace?: boolean }) => {
      if (!a.note?.trim() && !a.tags?.length && !a.replace) return fail("Pass a note or at least one tag");
      const res = await addToDayNote({ date: a.date ?? today(), note: a.note ?? null, tags: a.tags ?? [], replace: a.replace, source: "claude" }, ctx);
      return res.ok ? json({ ok: true, day_note: res.note }) : fail(res.error);
    },
    true,
  );

  tool(
    "log_medication",
    "Record that the user took a medication, supplement or skin-care product (matched to their list by name if possible).",
    z.object({ name: z.string().min(1).max(100), dose: z.string().max(100).optional(), date: date.optional() }),
    async (a: { name: string; dose?: string; date?: string }) => {
      const res = await logMedicationByName({ name: a.name, dose: a.dose ?? null, date: a.date ?? today(), source: "claude" }, ctx);
      return res.ok ? json({ ok: true }) : fail(res.error);
    },
    true,
  );

  const nutrientTotals = Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, z.number().min(0).optional().describe(`${NUTRIENTS[k].unit} for the whole day (or meal)`)])) as Record<
    (typeof NUTRIENT_KEYS)[number],
    z.ZodOptional<z.ZodNumber>
  >;

  tool(
    "import_weights",
    "Bulk import of a weight history from another app's export (up to 1000 rows per call, kg). Days that already have a weight in Visely are kept unless overwrite=true. Show the user a summary and get their OK first.",
    z.object({ weights: z.array(z.object({ date, weight_kg: z.number().min(20).max(400) })).min(1).max(1000), overwrite: z.boolean().default(false) }),
    async (a: { weights: { date: string; weight_kg: number }[]; overwrite: boolean }) => {
      if (a.weights.some((w) => w.date > today())) return fail("Dates in the future are not allowed");
      const res = await importWeights(a.weights, a.overwrite, ctx);
      return res.ok ? json({ ok: true, written: res.written, skipped_existing: res.skipped.length, skipped_dates: summarizeDates(res.skipped) }) : fail(res.error);
    },
    true,
  );

  tool(
    "import_day_totals",
    "Bulk import of daily nutrition totals from another app's export (up to 1000 rows per call). Each row is one day (or one meal of a day, with meal) with the totals as printed in the file; energy_kcal is required, give every other nutrient the file has. Rows become diary entries named \"Import aus <app>\" and count in all totals, averages and the measured maintenance calories. Days the user already logged in Visely are skipped; days imported before are replaced, so keep all rows of one day in the same call. Show the user a summary and get their OK first.",
    z.object({
      app: z.string().min(1).max(60).describe("Name of the source app, e.g. MyFitnessPal"),
      days: z.array(z.object({ date, meal: meal.optional().describe("Only when the file has per-meal totals"), ...nutrientTotals })).min(1).max(1000),
    }),
    async (a: { app: string; days: ({ date: string; meal?: z.infer<typeof meal> } & Record<string, number | string | undefined>)[] }) => {
      if (a.days.some((d) => d.date > today())) return fail("Dates in the future are not allowed");
      const rows = a.days.map(({ date: d, meal: m, ...n }) => ({ date: d, meal: m, nutrients: n as Record<string, number | undefined> }));
      const res = await importDayTotals({ app: a.app, rows }, ctx);
      return res.ok
        ? json({ ok: true, entries_written: res.written, days_written: res.days, earlier_import_entries_replaced: res.replaced, skipped_already_logged_days: summarizeDates(res.skippedLoggedDays), skipped_without_kcal: summarizeDates(res.emptyRows) })
        : fail(res.error);
    },
    true,
  );

  tool(
    "log_workout",
    "Log a completed strength workout. Exercises by exercise_id from get_training's exercise_library.",
    z.object({
      date,
      name: z.string().min(1).max(100),
      sets: z.array(z.object({ exercise_id: z.string().uuid(), reps: z.number().int().min(0).max(200), weight_kg: z.number().min(0).max(1000), rpe: z.number().min(1).max(10).optional(), warmup: z.boolean().optional() })).min(1).max(200),
    }),
    async (a: { date: string; name: string; sets: { exercise_id: string; reps: number; weight_kg: number; rpe?: number; warmup?: boolean }[] }) => {
      const w = await startWorkout({ planId: null, date: a.date, name: a.name }, ctx);
      if (!w.ok) return fail(w.error);
      for (const s of a.sets) {
        const r = await addSet({ workoutId: w.id, exerciseId: s.exercise_id, reps: s.reps, weight_kg: s.weight_kg, rpe: s.rpe, is_warmup: s.warmup }, ctx);
        if (!r.ok) return fail(`set failed: ${r.error}`);
      }
      await finishWorkout(w.id, ctx);
      return json({ ok: true, workout_id: w.id });
    },
    true,
  );
}
