// components/entreprise/TalentCard.tsx
"use client";

import { Clock } from "lucide-react";
import ProvenanceBadge from "@/app/components/ProvenanceBadge";

export default function TalentCard({ talent, onContact }: any) {
  return (
    <div className="bg-white shadow-md rounded-xl p-4 text-center">
      <img
        src={talent.avatar}
        alt={talent.name}
        className="w-16 h-16 rounded-full mx-auto object-cover"
      />
      <p className="font-semibold mt-3 line-clamp-1">{talent.name}</p>
      <span className="text-xs line-clamp-1">{talent.profession}</span>
      {talent.domaine && (
        <p className="text-[11px] font-semibold text-orange-700 mt-1 line-clamp-1">
          {talent.domaine}
        </p>
      )}
      <p className="text-sm text-gray-500 mt-1">{talent.points} pts</p>
      {talent.provenance && (
        <div className="mt-2 flex flex-row justify-center items-center gap-x-1 text-[11px] font-medium text-gray-600">
          <span className="-mb-0.5">Provient de : </span>
          <ProvenanceBadge provenance={talent.provenance} size={14} />
        </div>
      )}
      {talent.dateVisite && (
        <p className="mt-2 flex items-start justify-center gap-1 text-[11px] leading-snug text-gray-600">
          <Clock size={12} className="mt-0.5 shrink-0 text-orange-700" />
          <span>
            Visite le <b>{talent.dateVisite}</b>
          </span>
        </p>
      )}
      <div className="flex gap-2 mt-4">
        <button
          onClick={onContact}
          className="flex-1 bg-orange-700 text-white rounded py-2 text-sm"
        >
          Contacter
        </button>
        <a
          href={`/profil-talent/${talent.id}`}
          className="flex-1 border rounded py-2 text-sm"
        >
          Profil
        </a>
      </div>
    </div>
  );
}
