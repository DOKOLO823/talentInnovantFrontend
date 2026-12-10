"use client";

import { useEffect, useState } from "react";
import { Award, Flag, RefreshCcw, Users, UserPlus } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import ClassementCard from "@/app/components/common/ClassementCard";

export default function TabPerformances({
  userId,
  nom,
  isOwner,
}: {
  userId: number | string;
  nom?: string;
  isOwner: boolean;
}) {
  const [d, setD] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await apiFetch(`/entreprise/performances/${userId}`, {
          method: "GET",
        });
        if (cancelled) return;
        if (res?.statut === 200) setD(res);
        else setError(true);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex flex-col items-center justify-center py-20"
      >
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-orange-700" />
        <p className="mt-4 text-sm text-gray-600">
          Chargement des performances...
        </p>
      </div>
    );
  }

  if (error || !d) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="font-bold text-gray-900">
          Impossible de charger les performances
        </p>
        <button
          onClick={() => setReloadKey((k) => k + 1)}
          className="mt-5 flex items-center gap-2 rounded-full bg-orange-700 px-6 py-2.5 font-bold text-white shadow-lg shadow-orange-700/20 transition-all hover:bg-orange-800 active:scale-95"
        >
          <RefreshCcw size={18} /> Réessayer
        </button>
      </div>
    );
  }

  const sujet = isOwner ? "Vous avez" : `${nom ?? "Cette entreprise"} a`;
  const phrase =
    d.progression > 0
      ? `${sujet} dépassé ${d.progression} % des entreprises.`
      : isOwner
        ? "Publiez des challenges pour gagner vos premiers points !"
        : "Cette entreprise n'a pas encore de points.";

  const stats = [
    { icon: Award, label: "Points", value: d.points },
    {
      icon: Flag,
      label: "Challenges organisés",
      value: d.challenges_organises,
    },
    { icon: Users, label: "Participations reçues", value: d.participants },
    { icon: UserPlus, label: "Abonnés", value: d.abonnes },
  ];

  return (
    <div className="space-y-5">
      <h2 className="border-l-4 border-orange-700 pl-3 text-sm text-gray-800 md:text-base">
        {isOwner
          ? "Vos performances sur TALENT INNOVANT :"
          : `Performances de ${nom} :`}
      </h2>

      <ClassementCard
        rang={d.rang}
        exAequo={d.ex_aequo}
        total={d.total}
        progression={d.progression}
        phrase={phrase}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm"
          >
            <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-orange-100">
              <Icon className="h-5 w-5 text-orange-700" />
            </span>
            <p className="text-2xl font-extrabold text-orange-700 md:text-3xl">
              {value}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <p className="text-sm italic text-slate-500">
        {d.rang === 1 && d.points > 0
          ? "En tête du classement des entreprises : félicitations !"
          : "Les points se gagnent en organisant des challenges."}
      </p>
    </div>
  );
}
