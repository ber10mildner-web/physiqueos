/**
 * Which display values make sense for which cardio machine. The user types them
 * in after the session (about 10 seconds, no photo, no AI); Visely combines them
 * with the watch data in cardio-kcal.ts. Pure (tested).
 */
import type { CardioActivity } from "@/lib/data/types";

export type MachineKind = "stairs" | "treadmill" | "bike" | "rower" | "other";

export const MACHINE_VALUE_FIELDS = [
  "machine_level",
  "speed_kmh",
  "incline_pct",
  "machine_resistance",
  "machine_minutes",
  "machine_floors",
  "machine_steps",
  "machine_meters",
  "machine_watts",
  "machine_kcal",
] as const;
export type MachineValueField = (typeof MACHINE_VALUE_FIELDS)[number];

/** Whole numbers in the database. */
export const INTEGER_FIELDS: MachineValueField[] = ["machine_floors", "machine_steps", "machine_meters", "machine_watts", "machine_kcal"];

export function machineKind(activity: CardioActivity | string): MachineKind {
  switch (activity) {
    case "stairs":
      return "stairs";
    case "run":
    case "walk":
      return "treadmill";
    case "bike":
    case "elliptical":
      return "bike";
    case "row":
      return "rower";
    default:
      return "other";
  }
}

/** Fields in the order shown. "kcal from the display" is always last and optional. */
export const FIELDS_BY_KIND: Record<MachineKind, MachineValueField[]> = {
  stairs: ["machine_level", "machine_minutes", "machine_floors", "machine_steps", "machine_kcal"],
  treadmill: ["speed_kmh", "incline_pct", "machine_minutes", "machine_kcal"],
  bike: ["machine_resistance", "machine_minutes", "machine_watts", "machine_kcal"],
  rower: ["machine_minutes", "machine_meters", "machine_watts", "machine_kcal"],
  other: ["machine_minutes", "machine_kcal"],
};

export const fieldsFor = (activity: CardioActivity | string) => FIELDS_BY_KIND[machineKind(activity)];
