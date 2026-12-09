"use client";

import Link from "next/link";
import { BadgeCheck, Trophy, User } from "lucide-react";
import apifile from "@/app/lib/apifile";
import BoutonAbonnement from "./BoutonAbonnement";

const logoOf = (pp?: string | null) =>
  pp ? `${apifile}/${pp}` : "/assets/images/ppe.png";

export default function EntrepriseListCard({
  e,
  abonne,
  pending,
  onToggle,
}: {
  e: any;
  abonne: boolean;
  pending: boolean;
  onToggle: (id: number) => void;
}) {
  const href = `/profil-entreprise/${e.user_id}`;

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 relative flex flex-col">
      <span className="absolute top-4 right-4 bg-orange-50 text-orange-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-orange-100">
        {e.nombre_challenges} challenge{e.nombre_challenges > 1 ? "s" : ""}
      </span>

      <div className="text-center flex-1">
        <Link href={href} className="inline-block mb-4">
          <img
            src={logoOf(e.pp)}
            alt={e.nom}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-4 border-white shadow-md transition-transform hover:scale-105"
          />
        </Link>

        <Link href={href} className="block">
          <h3 className="font-bold text-lg text-gray-900 line-clamp-2 hover:text-orange-700 transition-colors">
            {e.nom}
          </h3>
        </Link>

        {e.certifie && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700">
            <BadgeCheck className="w-3.5 h-3.5" /> Certifiée
          </p>
        )}

        {e.service && (
          <p className="mt-1 text-sm text-gray-500 font-medium line-clamp-2">
            {e.service}
          </p>
        )}
        {e.domaine && (
          <p className="mt-1 text-[11px] font-semibold text-orange-700 line-clamp-2">
            {e.domaine}
          </p>
        )}

        <div className="flex items-center justify-center gap-3 my-4">
          <div className="flex items-center gap-1.5 px-3 py-1 bg-orange-50 rounded-full">
            <Trophy className="w-4 h-4 text-orange-600" />
            <span className="text-sm font-bold text-orange-700">
              {e.point} <span className="text-[10px]">pts</span>
            </span>
          </div>
          <span className="text-sm font-bold text-gray-600 px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
            {e.rang}
          </span>
        </div>
      </div>

      <BoutonAbonnement
        e={e}
        abonne={abonne}
        pending={pending}
        onToggle={onToggle}
      />
    </div>
  );
}
