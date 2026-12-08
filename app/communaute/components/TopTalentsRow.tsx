"use client";

// « Talents récemment actifs » : dropdown replié, chargé à la première ouverture.
// Modal explicatif une seule fois PAR UTILISATEUR et par navigateur (clé localStorage liée à l'id).

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ChevronDown,
  Crown,
  Lock,
  Mail,
  Medal,
  MessageCircle,
  Rocket,
  Star,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import { useAuth } from "@/app/context/AuthContext";
import Avatar from "./common/Avatar";
import ExpandableText from "./common/ExpandableText";
import ModalShell from "./common/ModalShell";
import { CardRowSkeleton } from "./common/Skeletons";

import apifile from "@/app/lib/apifile";
import CollabAction, {
  type CollabEtat,
} from "@/app/collaborateurs/components/CollabAction";
import useDroitContact from "@/app/lib/useDroitContact";
import CompetencesRow, { parseCompetences } from "./common/CompetencesRow";
import { ContactModal } from "@/app/components/entreprise/TalentContact";

type Etats = {
  actives: number[];
  envoyees: number[];
  recues: number[];
  indispos: number[];
};
const EMPTY_ETATS: Etats = {
  actives: [],
  envoyees: [],
  recues: [],
  indispos: [],
};

const CRITERES = [
  { icon: Trophy, text: "Participer aux challenges d'innovation" },
  { icon: UserCheck, text: "Compléter votre profil" },
  { icon: Rocket, text: "Partager vos projets dans la Communauté" },
  {
    icon: MessageCircle,
    text: "Interagir avec les publications des autres talents",
  },
  { icon: CalendarCheck, text: "Participer régulièrement aux échanges" },
];

const infoKey = (userId?: number | string | null) =>
  userId ? `ti_talents_actifs_info_v1_${userId}` : null;

export default function TopTalentsRow({
  defaultOpen = false,
}: {
  defaultOpen?: boolean;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(defaultOpen);
  const [infoOpen, setInfoOpen] = useState(false);
  const [talents, setTalents] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const canCollab = user?.statut === "talent"; // les entreprises ne collaborent pas : aucune action
  const [etats, setEtats] = useState<Etats | null>(null);

  const [contactTalent, setContactTalent] = useState<any>(null);
  const droit = useDroitContact(user?.statut === "entreprise");

  const loadEtats = async (list: any[]) => {
    const ids = list.map((t) => t.user_id).filter(Boolean);
    if (!canCollab || ids.length === 0) return;
    setEtats(null);
    try {
      const res = await apiFetch(
        `/reseau/collaborations/etats?ids=${ids.join(",")}`,
        { method: "GET" },
      );
      setEtats(res?.statut === 200 ? res.data : EMPTY_ETATS);
    } catch {
      setEtats(EMPTY_ETATS); // le serveur contrôle de toute façon l'envoi d'une demande
    }
  };

  const etatOf = (id: number): CollabEtat =>
    id === user?.id
      ? "self"
      : etats?.actives.includes(id)
        ? "active"
        : etats?.recues.includes(id)
          ? "received"
          : etats?.envoyees.includes(id)
            ? "sent"
            : "none";

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await apiFetch("/communaute/top-talents", { method: "GET" });
      if (res?.statut === 200) setTalents(res.data || []);

      if (res?.statut === 200) {
        setTalents(res.data || []);
        loadEtats(res.data || []); // en parallèle : la liste s'affiche sans attendre
      } else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const isEntreprise = user?.statut === "entreprise";

  useEffect(() => {
    if (defaultOpen && user && talents === null && !loading) load();
  }, [defaultOpen, user?.id]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (!next) return;

    if (talents === null && !loading) load();

    const key = infoKey(user?.id);
    if (key && canCollab) {
      try {
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, "1");
          setInfoOpen(true);
        }
      } catch {}
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 p-4 text-left"
      >
        <span className="flex items-center gap-2">
          <Users className="h-5 w-5 text-orange-700" />
          <h2 className="text-base font-bold text-slate-900">
            Talents récemment actifs
          </h2>
        </span>
        <ChevronDown
          className={`h-5 w-5 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="px-4 pb-4">
          {loading || talents === null ? (
            error ? null : (
              <CardRowSkeleton />
            )
          ) : null}

          {error ? (
            <div className="py-6 text-center">
              <p className="mb-3 text-sm text-slate-500">
                Impossible de charger le classement.
              </p>
              <button
                onClick={load}
                className="rounded-lg bg-orange-700 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-800"
              >
                Réessayer
              </button>
            </div>
          ) : talents && talents.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun talent récemment actif pour le moment. Soyez le premier !
            </p>
          ) : (
            talents && (
              <div className="-mx-4 flex items-stretch gap-3 overflow-x-auto px-4 scrollbar-hide">
                {talents.map((t, i) => {
                  const Icon =
                    i === 0 ? Crown : i === 1 ? Medal : i === 2 ? Star : null;
                  const nomComplet = `${t.nom ?? ""} ${t.prenom ?? ""}`.trim();
                  const domaine = t.domaine_nom ?? t.user?.domaine?.nom ?? null;
                  const competences = parseCompetences(
                    t.competence ?? t.competences,
                  );
                  const aProfession = !!t.profession?.trim();
                  const bloque = !!droit && !droit.autorise;

                  const entete = (
                    <>
                      <span className="relative mx-auto inline-block">
                        <Avatar
                          pp={t.user?.pp}
                          name={t.nom}
                          size={56}
                          className="border-2 border-white shadow-md"
                        />
                        {Icon && (
                          <span className="absolute -bottom-1 -right-1 rounded-full border border-slate-100 bg-white p-1 shadow">
                            <Icon className="h-3.5 w-3.5 text-orange-600" />
                          </span>
                        )}
                      </span>
                      <div className="mt-2 space-y-0.5">
                        <ExpandableText
                          lines={1}
                          className="text-sm font-bold text-slate-900"
                        >
                          {nomComplet}
                        </ExpandableText>
                        {(aProfession || !domaine) && (
                          <ExpandableText
                            lines={2}
                            className="text-xs text-slate-500"
                          >
                            {aProfession ? t.profession : "Innovateur"}
                          </ExpandableText>
                        )}
                      </div>
                    </>
                  );

                  return (
                    <div
                      key={t.user_id ?? t.id}
                      className="w-48 shrink-0 rounded-2xl border border-slate-200 bg-white p-3 text-center transition hover:shadow-md"
                    >
                      {isEntreprise ? (
                        <Link
                          href={`/profil-talent/${t.user_id}`}
                          className="block"
                        >
                          {entete}
                        </Link>
                      ) : (
                        <>
                          <Link
                            href={`/profil-talent/${t.user_id}`}
                            className="relative mx-auto inline-block"
                          >
                            <Avatar
                              pp={t.user?.pp}
                              name={t.nom}
                              size={56}
                              className="border-2 border-white shadow-md"
                            />
                            {Icon && (
                              <span className="absolute -bottom-1 -right-1 rounded-full border border-slate-100 bg-white p-1 shadow">
                                <Icon className="h-3.5 w-3.5 text-orange-600" />
                              </span>
                            )}
                          </Link>
                          <div className="mt-2 space-y-0.5">
                            <ExpandableText
                              lines={1}
                              className="text-sm font-bold text-slate-900"
                            >
                              {nomComplet}
                            </ExpandableText>
                            <ExpandableText
                              lines={1}
                              className="text-xs text-slate-500"
                            >
                              {aProfession
                                ? t.profession
                                : domaine || "Innovateur"}
                            </ExpandableText>
                          </div>
                        </>
                      )}

                      {/* Infos clés : compétences, sinon domaine. Les cartes gardent la même hauteur. */}
                      {/* Domaine : toujours orange. Compétences : bulles orange. Profession : toujours grise (plus haut). */}
                      {domaine && (
                        <ExpandableText
                          lines={2}
                          className="mt-1 text-[11px] font-semibold text-orange-700"
                        >
                          {domaine}
                        </ExpandableText>
                      )}
                      {competences.length > 0 ? (
                        <CompetencesRow items={competences} />
                      ) : (
                        !domaine && <div className="mt-2 h-6" />
                      )}

                      <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
                        {t.nombre_projets > 0 && (
                          <span className="rounded-full border border-orange-100 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                            {t.nombre_projets} projet
                            {t.nombre_projets > 1 ? "s" : ""}
                          </span>
                        )}
                        {t.nombre_challenges > 0 && (
                          <span className="rounded-full border border-orange-100 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                            {t.nombre_challenges} challenge
                            {t.nombre_challenges > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-center gap-1.5">
                        <span className="flex items-center gap-1 text-xs font-bold text-orange-700">
                          <Trophy className="h-3 w-3" /> {t.point} pts
                        </span>
                        <span className="rounded-full border border-slate-100 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                          {t.rang}
                        </span>
                      </div>

                      {canCollab && (
                        <div className="mt-3">
                          {etats ? (
                            <CollabAction
                              compact
                              userId={t.user_id}
                              name={t.nom}
                              avatarUrl={
                                t.user?.pp
                                  ? `${apifile}/${t.user.pp}`
                                  : "/assets/images/pp2.png"
                              }
                              disponible={!etats.indispos.includes(t.user_id)}
                              etat={etatOf(t.user_id)}
                              onSent={(id) =>
                                setEtats((p) =>
                                  p
                                    ? { ...p, envoyees: [...p.envoyees, id] }
                                    : p,
                                )
                              }
                            />
                          ) : (
                            <div className="h-8 animate-pulse rounded-xl bg-slate-100" />
                          )}
                        </div>
                      )}

                      {isEntreprise && (
                        <button
                          onClick={() => setContactTalent(t)}
                          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                            bloque
                              ? "border border-gray-200 bg-gray-100 text-gray-500 hover:bg-gray-200"
                              : "bg-orange-700 text-white hover:bg-orange-800"
                          }`}
                        >
                          {bloque ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : (
                            <Mail className="h-3.5 w-3.5" />
                          )}
                          Contacter
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      )}

      <ModalShell
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Être mis en valeur"
        panelClassName="sm:max-w-md"
        zClass="z-[800]"
      >
        <div className="p-5">
          <p className="text-sm leading-relaxed text-slate-600">
            Les entreprises voient les talents récemment actifs et peuvent les
            contacter pour collaborer.
            <br />
            Les talents récemment actifs sont sélectionnés selon leur activité
            récente sur TALENT INNOVANT. Vous êtes valorisé notamment lorsque
            vous :
          </p>
          <ul className="mt-4 space-y-3">
            {CRITERES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                  <Icon size={16} />
                </span>
                <span className="pt-1 text-sm font-medium text-slate-800">
                  {text}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-slate-500">
            Plus votre activité est récente et régulière, plus vous gagnez en
            visibilité.
          </p>
          <button
            onClick={() => setInfoOpen(false)}
            className="mt-5 w-full rounded-xl bg-orange-700 py-3 text-sm font-bold text-white transition hover:bg-orange-800"
          >
            J'ai compris
          </button>
        </div>
      </ModalShell>

      {contactTalent && (
        <ContactModal
          talent={{
            id: contactTalent.user_id,
            name: `${contactTalent.nom ?? ""} ${contactTalent.prenom ?? ""}`.trim(),
            profession: contactTalent.profession,
            avatar: contactTalent.user?.pp
              ? `${apifile}/${contactTalent.user.pp}`
              : "/assets/images/pp2.png",
          }}
          onClose={() => setContactTalent(null)}
        />
      )}
    </section>
  );
}
