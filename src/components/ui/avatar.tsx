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
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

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
          loading={preload ? "eager" : "lazy"}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{initials(name ?? "GitHub developer")}</span>
      )}
    </span>
  );
}
