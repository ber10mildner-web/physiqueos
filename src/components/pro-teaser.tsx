import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Card, buttonClass } from "./ui";

/** Shown instead of a Pro feature once billing is on and the user has no Pro. */
export function ProTeaser({ title, text, cta }: { title: string; text: string; cta: string }) {
  return (
    <Card>
      <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
        <Sparkles className="size-4 text-accent" /> {title}
      </div>
      <p className="mb-3 text-sm text-muted">{text}</p>
      <Link href="/settings/abo" className={buttonClass("secondary", "sm")}>
        {cta}
      </Link>
    </Card>
  );
}
