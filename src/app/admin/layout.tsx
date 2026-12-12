import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { isAppAdmin } from "@/lib/admin";

// Owner-only analytics website. Not linked for anyone else, not indexed, 404 for everybody but app admins.
export const metadata: Metadata = { title: { absolute: "Visely Analyse" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireUser();
  if (!(await isAppAdmin())) notFound();
  return <div className="min-h-dvh bg-bg">{children}</div>;
}
