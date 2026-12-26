"use client";

import { useState } from "react";
import { Check, Download, Link2 } from "lucide-react";

export function ShareButtons({ query, filename }: { query: string; filename: string }) {
  const [copy, setCopy] = useState<{ query: string; ok: boolean } | null>(null);
  // Both belong to the comparison they were made for.
  const state = copy?.query === query ? copy : null;
  const link = () => `${window.location.origin}/compare?${query}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link());
      setCopy({ query, ok: true });
    } catch {
      setCopy({ query, ok: false });
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={copyLink} className="wrapped-action-btn inline-flex cursor-pointer items-center gap-2 px-4">
          {state?.ok ? <Check className="size-3.5" aria-hidden="true" /> : <Link2 className="size-3.5" aria-hidden="true" />}
          <span aria-live="polite">{state?.ok ? "Link copied" : "Copy link"}</span>
        </button>
        <a href={`/api/compare-card?${query}`} download={filename} className="wrapped-action-btn inline-flex items-center gap-2 px-4">
          <Download className="size-3.5" aria-hidden="true" />
          Download image
        </a>
      </div>
      {state && !state.ok ? (
        <p role="alert" className="select-text break-all font-mono text-[11px] text-white">
          Your browser blocked copying. Here is the link: {link()}
        </p>
      ) : null}
    </div>
  );
}
