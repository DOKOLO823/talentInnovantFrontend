"use client";

import Link from "next/link";
import { Mail, Lock, Trophy, User } from "lucide-react";
import apifile from "@/app/lib/apifile";
import type { DroitContact } from "@/app/lib/useDroitContact";
import CompetencesRow from "@/app/communaute/components/common/CompetencesRow";

export const avatarOf = (pp?: string | null) =>
  pp ? `${apifile}/${pp}` : "/assets/images/pp2.png";

export default function TalentListCard({
  talent,
  droit,
  onContact,
}: {
  talent: any;
  droit: DroitContact | null;
  onContact: () => void;
}) {
  const bloque = !!droit && !droit.autorise;

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 relative">
      {talent.nombre_projets > 0 && (
        <span className="absolute top-4 right-4 bg-orange-50 text-orange-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-orange-100">
          {talent.nombre_projets} Projet(s)
        </span>
      )}

      <div className="text-center">
        <Link
          href={`/profil-talent/${talent.id}`}
          className="inline-block mb-4"
        >
          <img
            src={avatarOf(talent.pp)}
            alt={talent.name}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-4 border-white shadow-md transition-transform hover:scale-105"
          />
        </Link>

        <h3 className="font-bold text-lg mb-1 truncate text-gray-900">
          {talent.name}
        </h3>
        <p className="text-sm text-gray-500 font-medium line-clamp-2">
          {talent.profession}
        </p>
        <p className="text-[11px] font-semibold text-orange-700 mt-1 h-4 line-clamp-2">
          {talent.domaine || ""}
        </p>

        <CompetencesRow items={talent.competences} />

        <div className="flex items-center justify-center gap-3 my-4">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-orange-50 rounded-full">
            <Trophy className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-bold text-orange-700">
              {talent.points} <span className="text-[10px]">pts</span>
            </span>
          </div>
          <span className="text-sm font-bold text-gray-600 px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
            {talent.rang}
          </span>
        </div>

        <div className="flex items-center gap-x-2">
          <button
            onClick={onContact}
            className={`w-full font-semibold rounded-xl py-2 px-3 flex items-center justify-center gap-2 transition-all text-sm ${
              bloque
                ? "bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200"
                : "bg-orange-700 hover:bg-orange-800 text-white shadow-lg active:scale-95"
            }`}
          >
            {bloque ? (
              <Lock className="w-4 h-4" />
            ) : (
              <Mail className="w-4 h-4" />
            )}
            Contacter
          </button>
          <Link
            href={`/profil-talent/${talent.id}`}
            className="w-full font-semibold rounded-xl py-2 px-3 flex items-center justify-center gap-2 text-sm text-orange-700 border border-orange-700 hover:bg-orange-700 hover:text-white transition-all active:scale-95"
          >
            <User className="w-4 h-4" />
            Profil
          </Link>
        </div>
      </div>
    </div>
  );
}
