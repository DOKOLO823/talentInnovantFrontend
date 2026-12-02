"use client";

// Page de détails d'un challenge : « X talents s'intéressent » / « X talents aiment ».
// Deux lignes en colonne, chacune ouvre un modal avec les cartes de collaborateurs existantes.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import { TalentPropositionCard } from "@/app/collaborateurs/components/TalentPropositionCard";
import {
  ListModal,
  PP,
  Stack,
  ppUrl,
} from "@/app/collaborateurs/components/CommonRows";

type Kind = "interesses" | "likeurs";
type Preview = {
  count: number;
  apercu: { id: number | null; pp?: string | null }[];
};
type Etat = "active" | "sent" | "received" | "none" | "self";
type Etats = Record<number, Etat>;

const nf = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

const TITRE: Record<Kind, string> = {
  interesses: "Talents intéressés par ce challenge",
  likeurs: "Talents qui aiment ce challenge",
};

function formatTalentsText(
  kind: Kind,
  n: number,
  challengesite?: string,
): string {
  if (kind === "likeurs") {
    return `talent${n > 1 ? "s" : ""} ${n > 1 ? "aiment" : "aime"} ce challenge`;
  }
  const isTalentInnovant =
    challengesite?.trim().toLowerCase() === "talent innovant";
  const verbe =
    n > 1
      ? isTalentInnovant
        ? "participent"
        : "s'intéressent"
      : isTalentInnovant
        ? "participe"
        : "s'intéresse";
  return `talent${n > 1 ? "s" : ""} ${verbe} à ce challenge`;
}

function Line({
  data,
  label,
  onClick,
}: {
  data: Preview;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full max-w-md items-center gap-2.5 rounded-xl px-1 py-1 text-left transition hover:bg-orange-50"
    >
      <Stack
        srcs={data.apercu.slice(0, 3).map((a) => ppUrl(a.pp))}
        fallback={PP}
      />
      <span className="min-w-0 flex-1 text-sm leading-tight text-gray-700">
        <b className="text-orange-700">{nf(data.count)}</b> {label}
      </span>
      <span className="inline-flex shrink-0 items-center text-xs font-bold text-orange-700 group-hover:underline">
        Voir <ChevronRight size={14} />
      </span>
    </button>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      ))}
    </div>
  );
}

function SelfTile({ t }: { t: any }) {
  const nom =
    `${t.talent?.nom ?? ""} ${t.talent?.prenom ?? ""}`.trim() || "Vous";
  return (
    <div className="flex min-w-0 flex-col items-center justify-center rounded-2xl border border-orange-200 bg-orange-50/40 p-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ppUrl(t.pp)}
        alt=""
        className="h-16 w-16 rounded-full border-4 border-white object-cover shadow-sm"
      />
      <p className="mt-2 line-clamp-2 text-sm font-bold text-slate-900">
        {nom}
      </p>
      <span className="mt-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
        Vous
      </span>
    </div>
  );
}

function TalentsModal({
  challengeId,
  kind,
  relations,
  canCollab,
  mergeEtats,
  onSuccess,
  onClose,
}: {
  challengeId: number | string;
  kind: Kind;
  relations: any;
  canCollab: boolean;
  mergeEtats: (items: any[]) => void;
  onSuccess: (id: number) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  const load = useCallback(
    async (p: number) => {
      if (busy.current) return;
      busy.current = true;
      if (p === 1) setLoading(true);
      else setLoadingMore(true);
      setError(false);
      try {
        const res = await apiFetch(
          `/challenge/talents-liste/${challengeId}?type=${kind}&page=${p}`,
          { method: "GET" },
        );
        if (res?.statut !== 200) throw new Error();
        const got: any[] = res.data.items || [];
        setItems((prev) =>
          p === 1
            ? got
            : [...prev, ...got.filter((n) => !prev.some((o) => o.id === n.id))],
        );
        mergeEtats(got); // l'état central est mis à jour : l'autre modal le reflète aussitôt
        setPage(p);
        setHasMore(!!res.data.has_more);
      } catch {
        setError(true);
      } finally {
        busy.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [challengeId, kind, mergeEtats],
  );

  useEffect(() => {
    load(1); // rechargé à chaque ouverture : états toujours à jour
  }, [load]);

  return (
    <ListModal title={TITRE[kind]} onClose={onClose} wide>
      {loading ? (
        <SkeletonGrid />
      ) : error && items.length === 0 ? (
        <div className="py-8 text-center">
          <p className="mb-3 text-sm text-slate-500">
            Impossible de charger la liste.
          </p>
          <button
            onClick={() => load(1)}
            className="rounded-lg bg-orange-700 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-800"
          >
            Réessayer
          </button>
        </div>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          Aucun talent à afficher.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((t) =>
              t.est_moi ? (
                <SelfTile key={t.id} t={t} />
              ) : (
                <div key={t.id} className="min-w-0">
                  <TalentPropositionCard
                    talent={t}
                    relations={relations}
                    onSuccess={onSuccess}
                    hideAction={!canCollab}
                  />
                </div>
              ),
            )}
          </div>
          {error && (
            <p className="mt-3 text-center text-sm text-red-600">
              Chargement impossible. Réessayez.
            </p>
          )}
          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={() => load(page + 1)}
                disabled={loadingMore}
                className="flex items-center gap-2 rounded-lg border border-orange-700 px-5 py-2 text-sm font-bold text-orange-700 hover:bg-orange-50 disabled:opacity-60"
              >
                {loadingMore && <Loader2 size={14} className="animate-spin" />}{" "}
                Voir plus
              </button>
            </div>
          )}
        </>
      )}
    </ListModal>
  );
}

export default function ChallengeTalentsIndicators({
  challengeId,
  challengesite,
  currentUser,
  refreshKey,
  onLoginRequired,
}: {
  challengeId: number | string;
  challengesite?: string;
  currentUser: any;
  refreshKey?: string;
  onLoginRequired?: (kind: Kind) => void;
}) {
  const [summary, setSummary] = useState<{
    interesses: Preview;
    likeurs: Preview;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Kind | null>(null);
  const [etats, setEtats] = useState<Etats>({});

  const userId = currentUser?.id;
  const canCollab = currentUser?.statut === "talent";

  useEffect(() => {
    if (!challengeId) {
      setLoading(false);
      return;
    }
    let off = false;
    apiFetch(`/challenge/talents-resume/${challengeId}`, { method: "GET" })
      .then((res: any) => {
        if (!off && res?.statut === 200) {
          setSummary({
            interesses: res.data.interesses,
            likeurs: res.data.likeurs,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!off) setLoading(false);
      });
    return () => {
      off = true;
    };
  }, [challengeId, userId, refreshKey]);

  // État de collaboration UNIQUE, partagé par les deux modals
  const mergeEtats = useCallback((list: any[]) => {
    setEtats((prev) => {
      const next = { ...prev };
      list.forEach((t) => {
        if (t?.id && t.etat) next[t.id] = t.etat;
      });
      return next;
    });
  }, []);

  const onSuccess = useCallback(
    (id: number) => setEtats((p) => ({ ...p, [id]: "sent" })),
    [],
  );

  const relations = useMemo(() => {
    const ids = (e: Etat) =>
      Object.keys(etats)
        .filter((k) => etats[+k] === e)
        .map(Number);
    return {
      ids_demandes_envoyees: ids("sent"),
      ids_demandes_recues: ids("received"),
      ids_collaborations_actives: ids("active"),
    };
  }, [etats]);

  if (loading && !summary) {
    return (
      <div className="mt-4 space-y-2 px-4 md:px-6">
        <div className="h-6 w-64 max-w-full animate-pulse rounded-full bg-slate-100" />
        <div className="h-6 w-56 max-w-full animate-pulse rounded-full bg-slate-100" />
      </div>
    );
  }

  const i = summary?.interesses;
  const l = summary?.likeurs;
  if (!((i?.count ?? 0) > 0) && !((l?.count ?? 0) > 0)) return null; // ligne absente si 0

  // Connecté : modal des talents. Visiteur : modal de connexion / inscription existant.
  const choose = (k: Kind) => (currentUser ? setOpen(k) : onLoginRequired?.(k));

  return (
    <div className="mt-4 flex flex-col items-start gap-1.5 px-4 md:px-6">
      {i && i.count > 0 && (
        <Line
          data={i}
          label={formatTalentsText("interesses", i.count, challengesite)}
          onClick={() => choose("interesses")}
        />
      )}
      {l && l.count > 0 && (
        <Line
          data={l}
          label={formatTalentsText("likeurs", l.count, challengesite)}
          onClick={() => choose("likeurs")}
        />
      )}

      {open && currentUser && (
        <TalentsModal
          challengeId={challengeId}
          kind={open}
          relations={relations}
          canCollab={canCollab}
          mergeEtats={mergeEtats}
          onSuccess={onSuccess}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
