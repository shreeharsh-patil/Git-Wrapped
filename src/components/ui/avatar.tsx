"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { cn, initials } from "@/lib/utils";

export function Avatar({
  src,
  name,
  className,
  sizes = "96px",
  preload = false,
  style,
}: {
  src?: string | null;
  name?: string | null;
  className?: string;
  sizes?: string;
  preload?: boolean;
  style?: CSSProperties;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-ink-raised font-mono text-[0.7em] uppercase tracking-widest text-acid",
        className,
      )}
      style={style}
    >
      {showImage ? (
        <Image
          src={src!}
          alt={`${name ?? "Developer"}'s GitHub avatar`}
          fill
          sizes={sizes}
          preload={preload}
          loading={preload ? undefined : "lazy"}
          className="object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span aria-hidden="true">{initials(name ?? "GitHub developer")}</span>
      )}
    </span>
  );
}
