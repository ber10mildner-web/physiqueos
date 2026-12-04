"use server";
import { markTourDone } from "@/lib/data/tour";

/** The app tour was finished or skipped: don't start it by itself again. */
export async function finishTour() {
  await markTourDone();
}
