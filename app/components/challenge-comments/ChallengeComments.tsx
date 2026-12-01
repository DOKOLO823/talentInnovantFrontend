"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { MessageCircle, RotateCcw } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import CommentComposer, {
  type ComposerPayload,
} from "@/app/communaute/components/comments/CommentComposer";
import { CommentSkeleton } from "@/app/communaute/components/common/Skeletons";
import ChallengeCommentThread, {
  type CC,
  type Shared,
} from "./ChallengeCommentItem";

type Tri = "recents" | "populaires" | "interpellations";
export type CStats = {
  total: number;
  interpellations: number;
  non_lus: number;
};

const FILTRES: { id: Tri; label: string }[] = [
  { id: "recents", label: "Les plus récents" },
  { id: "populaires", label: "Les plus populaires" },
  { id: "interpellations", label: "Interpellations" },
];

export default function ChallengeComments({
  challengeId,
  ownerId,
  currentUser,
  stats,
  onStatsChange,
  onLoginRequired,
  composerOffsetClass = "bottom-[4.5rem] md:bottom-0",
}: {
  challengeId: number | string;
  ownerId: number;
  currentUser: any;
  stats: CStats;
  onStatsChange: (p: Partial<CStats>) => void;
  onLoginRequired: (message: string) => void;
  composerOffsetClass?: string; // ajuster si votre barre mobile du bas a une autre hauteur
}) {
  const authed = !!currentUser;
  const isOwner = authed && Number(currentUser.id) === Number(ownerId);

  // Le créateur arrive directement sur les interpellations
  const [tri, setTri] = useState<Tri>(isOwner ? "interpellations" : "recents");
  const [items, setItems] = useState<CC[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [interpeller, setInterpeller] = useState(false);
  const sessionAt = useRef<string | null>(null); // fige « nouveau / lu » pendant la session
  const req = useRef(0);

  const load = useCallback(
    async (p: number, t: Tri) => {
      const id = ++req.current;
      if (p === 1) setLoading(true);
      else setLoadingMore(true);
      setError(false);
      try {
        const q = new URLSearchParams({ tri: t, page: String(p) });
        if (sessionAt.current) q.set("depuis", sessionAt.current);
        const res = await apiFetch(
          `/challenge/commentaires/${challengeId}?${q}`,
          { method: "GET" },
        );
        if (id !== req.current) return;
        if (res?.statut !== 200) throw new Error();
        if (!sessionAt.current) sessionAt.current = res.depuis;
        setItems((prev) =>
          p === 1
            ? res.data
            : [
                ...prev,
                ...res.data.filter((n: CC) => !prev.some((o) => o.id === n.id)),
              ],
        );
        setPage(p);
        setHasMore(!!res.has_more);
        if (res.stats) onStatsChange(res.stats);
      } catch {
        if (id === req.current) setError(true);
      } finally {
        if (id === req.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [challengeId, onStatsChange],
  );

  useEffect(() => {
    load(1, tri);
  }, [tri, load]);

  // ───── Lecture : les commentaires réellement vus sont envoyés par lots
  const queue = useRef<Set<number>>(new Set());
  const timer = useRef<any>(null);
  const flush = useCallback(async () => {
    const ids = [...queue.current];
    queue.current.clear();
    if (!ids.length) return;
    try {
      const res = await apiFetch(`/challenge/commentaires-lus/${challengeId}`, {
        method: "POST",
        body: JSON.stringify({ ids }),
      });
      if (res?.statut === 200) onStatsChange({ non_lus: res.non_lus });
    } catch {
      /* ils seront renvoyés à la prochaine vue */
    }
  }, [challengeId, onStatsChange]);
  const flushRef = useRef(flush);
  flushRef.current = flush;

  const markVisible = useCallback((id: number) => {
    queue.current.add(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flushRef.current(), 1500);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      flushRef.current();
    },
    [],
  );

  // ───── Envoi (commentaire ou réponse)
  const send = async (
    payload: ComposerPayload,
    parent?: { id: number; replyToId: number },
  ): Promise<CC | null> => {
    if (!authed) {
      onLoginRequired(
        "Connectez-vous ou créez gratuitement un compte pour participer à la discussion.",
      );
      return null;
    }
    try {
      const res = await apiFetch(`/challenge/commentaires/${challengeId}`, {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          parent_id: parent?.id ?? null,
          reply_to_user_id: parent?.replyToId ?? null,
          interpeller: !parent && interpeller && !isOwner,
        }),
      });
      if (res?.statut !== 200) {
        toast.error(
          res?.message || "Votre commentaire n'a pas pu être envoyé.",
        );
        return null;
      }
      toast.success(
        parent
          ? "Votre réponse a été ajoutée."
          : "Votre commentaire a été ajouté.",
      );
      onStatsChange(res.stats);
      return res.data as CC;
    } catch {
      toast.error("Erreur de connexion. Vérifiez votre réseau.");
      return null;
    }
  };

  const submitMain = async (payload: ComposerPayload) => {
    const created = await send(payload);
    if (!created) return false;
    setInterpeller(false);
    if (tri !== "interpellations" || created.interpelle)
      setItems((p) => [created, ...p]);
    return true;
  };

  const remove = useCallback(
    async (id: number, isReply: boolean) => {
      try {
        const res = await apiFetch(`/challenge/commentaire/${id}/supprimer`, {
          method: "POST",
        });
        if (res?.statut !== 200) {
          toast.error(res?.message || "Suppression impossible.");
          return false;
        }
        if (!isReply) setItems((p) => p.filter((c) => c.id !== id));
        if (res.stats) onStatsChange(res.stats);
        toast.success("Commentaire supprimé.");
        return true;
      } catch {
        toast.error("Erreur de connexion.");
        return false;
      }
    },
    [onStatsChange],
  );

  const shared: Shared = {
    authed,
    onLoginRequired,
    onDelete: remove,
    onVisible: authed ? markVisible : undefined,
  };

  // ───── Séparation « nouveaux / déjà lus »
  const nbNew = items.filter((c) => c.non_lu).length;
  const groups = tri !== "populaires" && nbNew > 0;
  const lastIsNew = items.length > 0 && items[items.length - 1].non_lu;
  let seenNew = false;
  let shownRead = false;

  const Divider = ({
    text,
    strong = false,
  }: {
    text: string;
    strong?: boolean;
  }) => (
    <div className="flex items-center gap-3 py-1">
      <span
        className={`h-px flex-1 ${strong ? "bg-orange-300" : "bg-slate-200"}`}
      />
      <span
        className={`text-xs font-bold ${strong ? "text-orange-700" : "text-slate-400"}`}
      >
        {text}
      </span>
      <span
        className={`h-px flex-1 ${strong ? "bg-orange-300" : "bg-slate-200"}`}
      />
    </div>
  );

  const placeholder =
    "Une question ou une précision à demander ? Écrivez ici...";

  const footer =
    authed && !isOwner ? (
      <label
        className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-xs text-slate-600"
        title="Le créateur recevra une notification pour consulter et répondre."
      >
        <input
          type="checkbox"
          checked={interpeller}
          onChange={(e) => setInterpeller(e.target.checked)}
          className="h-4 w-4 accent-orange-700"
        />
        Interpeller le créateur du challenge
      </label>
    ) : null;

  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white">
      {/* Filtres */}
      <div className="flex gap-2 overflow-x-auto px-4 pt-4 pb-2 no-scrollbar scrollbar-hide">
        {FILTRES.map((f) => (
          <button
            key={f.id}
            onClick={() => setTri(f.id)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
              tri === f.id
                ? "bg-orange-700 text-white"
                : "border bg-white text-slate-600 hover:border-orange-200"
            }`}
          >
            {f.label}
            {f.id === "interpellations" &&
              stats.interpellations > 0 &&
              ` (${stats.interpellations})`}
          </button>
        ))}
      </div>

      {/* Liste */}
      <div className="px-4 pb-4 pt-2">
        {loading ? (
          <CommentSkeleton />
        ) : error && items.length === 0 ? (
          <div className="py-10 text-center">
            <p className="mb-3 text-sm text-slate-500">
              Impossible de charger les commentaires.
            </p>
            <button
              onClick={() => load(1, tri)}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-700 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-800"
            >
              <RotateCcw size={14} /> Réessayer
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 text-center">
            <MessageCircle size={36} className="mx-auto mb-3 text-orange-300" />
            {tri === "interpellations" ? (
              <p className="text-sm text-slate-500">
                Aucune interpellation pour le moment.
              </p>
            ) : isOwner ? (
              <p className="mx-auto max-w-sm text-sm text-slate-500">
                Aucun commentaire pour le moment. Les questions des talents
                apparaîtront ici.
              </p>
            ) : (
              <>
                <p className="font-bold text-slate-800">
                  Une question sur ce challenge ?
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
                  Une information qui manque, une règle peu claire, une
                  incompréhension… Posez votre question ici : le créateur et les
                  autres talents pourront vous répondre.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {items.map((c) => {
              let head: React.ReactNode = null;
              if (groups && c.non_lu && !seenNew) {
                seenNew = true;
                head = (
                  <Divider
                    strong
                    text={`${nbNew}${hasMore && lastIsNew ? "+" : ""} nouveau${nbNew > 1 ? "x" : ""} commentaire${nbNew > 1 ? "s" : ""}`}
                  />
                );
              } else if (groups && !c.non_lu && seenNew && !shownRead) {
                shownRead = true;
                head = <Divider text="Déjà lus" />;
              }
              return (
                <div key={c.id} className="space-y-5">
                  {head}
                  <ChallengeCommentThread
                    comment={c}
                    sessionAt={sessionAt.current}
                    shared={shared}
                    onSubmitReply={send}
                  />
                </div>
              );
            })}

            {hasMore && (
              <button
                onClick={() => load(page + 1, tri)}
                disabled={loadingMore}
                className="text-sm font-semibold text-orange-700 hover:underline disabled:opacity-60"
              >
                {loadingMore ? "Chargement..." : "Voir plus de commentaires"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Saisie fixe en bas de la zone */}
      <div
        className={`sticky ${composerOffsetClass} z-10 rounded-b-2xl border-t border-slate-100 bg-white px-3 py-3 sm:px-4`}
      >
        {authed ? (
          <CommentComposer
            showStickersByDefault
            placeholder={placeholder}
            onSubmit={submitMain}
            footer={footer}
          />
        ) : (
          <button
            onClick={() =>
              onLoginRequired(
                "Connectez-vous ou créez gratuitement un compte pour participer à la discussion.",
              )
            }
            className="w-full rounded-2xl bg-slate-100 px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-slate-200"
          >
            {placeholder}
          </button>
        )}
      </div>
    </div>
  );
}
