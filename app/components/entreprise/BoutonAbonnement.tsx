"use client";

import Link from "next/link";
import { Loader2, User } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";

export default function BoutonAbonnement({
  e,
  abonne,
  pending,
  onToggle,
  compact = false,
}: {
  e: { id: number; user_id: number };
  abonne: boolean;
  pending: boolean;
  onToggle: (id: number) => void;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const taille = compact ? "py-1.5 text-xs" : "py-2 px-3 text-sm";

  // Sa propre entreprise : pas d'abonnement, seulement le profil
  if (user?.id === e.user_id) {
    return (
      <Link
        href={`/profil-entreprise/${e.user_id}`}
        className={`mt-auto flex w-full items-center justify-center gap-2 rounded-xl border border-orange-700 font-semibold text-orange-700 transition hover:bg-orange-700 hover:text-white ${taille}`}
      >
        <User className="h-4 w-4" /> Voir le profil
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onToggle(e.id)}
      disabled={pending}
      className={`mt-auto flex w-full items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-95 disabled:opacity-70 ${taille} ${
        abonne
          ? "border border-gray-200 bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600"
          : "bg-orange-700 text-white hover:bg-orange-800"
      }`}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {abonne ? "Abonné" : "S'abonner"}
    </button>
  );
}
