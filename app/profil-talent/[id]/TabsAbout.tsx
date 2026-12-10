"use client";

import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "@/app/lib/api";

export default function TabsAbout({ user }: any) {
  const formattedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const secondaryDomains =
    user?.domaines_secondaires?.length > 0
      ? user.domaines_secondaires.map((d: any) => d.nom).join(" - ")
      : null;

  const getLevelData = (pts: any) => {
    const points = parseInt(pts) || 0;
    if (points >= 10000) return { name: "Visionnaire", stars: 5 };
    if (points >= 5000) return { name: "Leader", stars: 4 };
    if (points >= 2500) return { name: "Élite", stars: 3 };
    if (points >= 1000) return { name: "Expert", stars: 2 };
    return { name: "Explorateur", stars: 1 };
  };

  const performanceText = () => {
    if (!perf) return "Calcul en cours...";
    if (perf.points <= 0) return "Pas encore de points";
    if (perf.rang === 1) return "1er sur l'ensemble de la plateforme";
    return `Top ${Math.max(1, 100 - perf.progression)}% des meilleurs talents`;
  };

  const levelInfo = getLevelData(user?.points);

  const getStars = (filledCount: number) => (
    <span className="inline-flex items-center mx-2">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          size={16}
          className={
            i < filledCount
              ? "fill-yellow-400 text-yellow-400"
              : "text-gray-300"
          }
        />
      ))}
    </span>
  );

  const [perf, setPerf] = useState<any>(null);

  useEffect(() => {
    if (!user?.id) return;
    let annule = false;
    apiFetch(`/talent/performances/${user.id}`, { method: "GET" })
      .then((res) => !annule && res?.statut === 200 && setPerf(res))
      .catch(() => {});
    return () => {
      annule = true;
    };
  }, [user?.id]);

  return (
    <div className="space-y-3">
      <Item label="Domaine principal" value={user?.domaine?.nom} user={user} />
      <Item label="Domaines secondaires" value={secondaryDomains} />
      <Item label="Compétences" value={user?.skills?.join(", ")} />
      {user?.institution && (
        <Item label="Établissement fréquenté" value={user.institution} />
      )}

      <Item
        label="Performance globale sur TALENT INNOVANT"
        value={performanceText()}
      />

      <Item
        label="Niveau"
        value={
          <div className="flex items-center flex-wrap">
            <span className="font-semibold">{levelInfo.name}</span>
            {getStars(levelInfo.stars)}
            <span className="text-gray-500 font-normal text-sm">
              ({user?.points || 0} pts)
            </span>
          </div>
        }
      />

      <Item label="Région" value={user?.region} />
      <Item label="Ville" value={user?.city} />
      <Item label="Localisation" value={user?.location} />
      <Item label="Date d'adhésion à TALENT INNOVANT" value={formattedDate} />
    </div>
  );
}

function Item({ label, value, user }: any) {
  return (
    <div className="bg-white p-4 rounded-lg shadow mb-3">
      <p className="text-sm text-gray-500">{label}</p>
      <div className="text-lg font-semibold text-gray-800">{value || "—"}</div>
      {label === "Domaine principal" && user?.domaine?.description && (
        <span className="text-sm text-gray-600">
          ({user.domaine.description})
        </span>
      )}
    </div>
  );
}
