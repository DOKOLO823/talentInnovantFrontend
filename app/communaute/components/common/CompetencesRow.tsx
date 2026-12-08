"use client";

import { useRef, type MouseEvent } from "react";

// Accepte une chaîne « a, b, c » ou un tableau
export const parseCompetences = (raw: any): string[] => {
  const liste = Array.isArray(raw) ? raw : String(raw ?? "").split(",");
  return Array.from(
    new Set(liste.map((s: any) => String(s).trim()).filter(Boolean)),
  );
};

// Emplacement de hauteur fixe : les cartes restent alignées même sans compétences.
export default function CompetencesRow({ items }: { items?: any }) {
  const list = parseCompetences(items);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startLeft: 0 });

  const down = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    drag.current = {
      active: true,
      startX: e.clientX,
      startLeft: el.scrollLeft,
    };
  };
  const move = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    el.scrollLeft = drag.current.startLeft - (e.clientX - drag.current.startX);
  };
  const stop = () => {
    drag.current.active = false;
  };

  return (
    <div className="mt-2 h-6">
      {list.length > 0 && (
        <div
          ref={ref}
          onMouseDown={down}
          onMouseMove={move}
          onMouseUp={stop}
          onMouseLeave={stop}
          className="w-full min-w-0 overflow-x-auto overflow-y-hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="mx-auto flex w-max items-center gap-1.5 px-1">
            {list.map((c, i) => (
              <span
                key={i}
                className="shrink-0 select-none whitespace-nowrap rounded-lg border border-gray-100 bg-gray-100 px-2 py-0.5 text-[10px] font-semibold "
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
