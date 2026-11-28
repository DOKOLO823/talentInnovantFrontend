"use client";

import { useState } from "react";
import { PROVENANCE_LOGOS, type Provenance } from "@/lib/provenance";

export default function ProvenanceBadge({
  provenance,
  size = 16,
  className = "",
}: {
  provenance: Provenance | string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = (PROVENANCE_LOGOS as Record<string, string>)[provenance];

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)} // logo absent : on n'affiche que le nom
          style={{ width: size, height: size }}
          className="object-contain shrink-0"
        />
      )}
      <span>{provenance}</span>
    </span>
  );
}
