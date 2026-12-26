import { Star } from "lucide-react";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export function StarButton({ className }: { className?: string }) {
  return (
    <a
      href={SITE.repo}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("wrapped-action-btn group pointer-events-auto inline-flex items-center gap-2 px-4", className)}
    >
      <Star className="size-3.5 transition-colors group-hover:fill-[#f4cb46] group-hover:text-[#f4cb46]" aria-hidden="true" />
      <span>Star on GitHub</span>
    </a>
  );
}
