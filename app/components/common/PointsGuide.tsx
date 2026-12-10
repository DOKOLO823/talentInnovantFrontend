"use client";

import {
  CalendarCheck,
  Heart,
  MapPin,
  MessageCircle,
  Rocket,
  Share2,
  Sparkles,
  Trophy,
  UserCheck,
} from "lucide-react";

// Une ligne par façon de gagner des points. Modifiez ce tableau pour ajouter,
// retirer ou préciser une action (champ optionnel `pts` pour afficher un montant).
const ACTIONS: {
  icon: any;
  titre: string;
  detail: string;
  pts?: string;
}[] = [
  {
    icon: Trophy,
    titre: "Participer aux challenges",
    detail: "Rejoignez un challenge d'innovation et soumettez votre projet.",
  },
  {
    icon: UserCheck,
    titre: "Compléter votre profil",
    detail:
      "Photo, bio, domaines, compétences, établissement : un profil complet compte.",
  },
  {
    icon: MapPin,
    titre: "Renseigner votre localisation",
    detail: "Indiquez votre région et votre ville.",
  },
  {
    icon: Rocket,
    titre: "Partager vos projets",
    detail: "Publiez vos projets dans la section Communauté.",
  },
  {
    icon: MessageCircle,
    titre: "Commenter les publications",
    detail: "Échangez avec les autres talents et donnez votre avis.",
  },
  {
    icon: Heart,
    titre: "Liker et partager les publications",
    detail: "Soutenez les projets et les publications que vous appréciez.",
  },

  {
    icon: CalendarCheck,
    titre: "Rester actif régulièrement",
    detail: "Une activité récente et régulière vous fait gagner en visibilité.",
  },
];

export default function PointsGuide({
  proprietaire,
}: {
  proprietaire: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-start gap-3 border-b border-slate-100 bg-orange-50/60 px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-700 text-white">
          <Sparkles size={18} />
        </span>
        <div>
          <h3 className="text-sm font-bold text-slate-900 md:text-base">
            Comment gagner des points ?
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 md:text-sm">
            {proprietaire
              ? "Vos points augmentent avec votre activité sur TALENT INNOVANT. Voici ce qui compte :"
              : "Les points d'un talent augmentent avec son activité sur TALENT INNOVANT :"}
          </p>
        </div>
      </header>

      <ul className="grid gap-px bg-slate-100 sm:grid-cols-2">
        {ACTIONS.map(({ icon: Icon, titre, detail, pts }) => (
          <li
            key={titre}
            className="flex items-start gap-3 bg-white px-5 py-3.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
              <Icon size={16} />
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                {titre}
                {pts && (
                  <span className="rounded-full border border-orange-100 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                    {pts}
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                {detail}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <footer className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 text-center">
        Plus votre activité est récente et régulière, plus vous montez dans le
        classement.
      </footer>
    </section>
  );
}
