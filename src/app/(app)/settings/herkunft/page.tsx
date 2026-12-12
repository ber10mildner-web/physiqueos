import { redirect } from "next/navigation";

// The traffic view moved into the owner dashboard (visely.de/admin).
export default function TrafficPage() {
  redirect("/admin?tage=30");
}
