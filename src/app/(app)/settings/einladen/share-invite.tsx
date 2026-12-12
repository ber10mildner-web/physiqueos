"use client";
import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui";

/** The personal invite link with the phone's share sheet (WhatsApp, Instagram, ...) and a copy button. */
export function ShareInvite({ url }: { url: string }) {
  const { t } = useI18n();
  const r = t.referral;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the link is shown and can be selected */
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Visely", text: r.shareText, url });
        return;
      } catch {
        return; // cancelled
      }
    }
    await copy();
  };
  return (
    <div className="space-y-2">
      <div className="num select-all truncate rounded-2xl bg-surface-2 px-3.5 py-3 text-sm">{url}</div>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" onClick={share}>
          <Share2 className="mr-1.5 size-4" /> {r.share}
        </Button>
        <Button type="button" variant="secondary" onClick={copy}>
          {copied ? <Check className="mr-1.5 size-4" /> : <Copy className="mr-1.5 size-4" />} {copied ? r.copied : r.copy}
        </Button>
      </div>
    </div>
  );
}
