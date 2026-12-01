"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  AtSign,
  ChevronDown,
  ChevronUp,
  Heart,
  Loader2,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import Avatar from "@/app/communaute/components/common/Avatar";
import ExpandableText from "@/app/communaute/components/common/ExpandableText";
import CommentComposer, {
  type ComposerPayload,
} from "@/app/communaute/components/comments/CommentComposer";
import { StickerView } from "@/app/communaute/components/comments/StickerPicker";
import { getSticker } from "@/app/communaute/lib/Stickers";

export type CC = {
  id: number;
  parent_id: number | null;
  contenu: string | null;
  sticker: string | null;
  interpelle: boolean;
  likes: number;
  jai_like: boolean;
  reponses: number;
  reponses_non_lues: number;
  non_lu: boolean;
  created_at: string;
  il_y_a: string;
  est_createur: boolean;
  peut_supprimer: boolean;
  auteur: {
    id: number;
    nom_complet: string;
    pp: string | null;
    statut: string;
  };
  reply_to: { id: number; nom_complet: string } | null;
};

export type Shared = {
  authed: boolean;
  onLoginRequired: (message: string) => void;
  onVisible?: (id: number) => void;
  onDelete: (id: number, isReply: boolean) => Promise<boolean>;
};

const profil = (a: { id: number; statut: string }) =>
  a.statut === "entreprise"
    ? `/profil-entreprise/${a.id}`
    : `/profil-talent/${a.id}`;

// ───────────────────────────── une bulle
function Bubble({
  comment,
  onReply,
  shared,
  small = false,
  isReply = false,
}: {
  comment: CC;
  onReply: () => void;
  shared: Shared;
  small?: boolean;
  isReply?: boolean;
}) {
  const [c, setC] = useState(comment);
  const [liking, setLiking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sticker = getSticker(c.sticker ?? undefined);

  // Lu = réellement vu à l'écran (60 % pendant 0,7 s)
  useEffect(() => {
    if (!c.non_lu || !shared.onVisible || !ref.current) return;
    let t: any;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          t = setTimeout(() => {
            shared.onVisible?.(c.id);
            obs.disconnect();
          }, 700);
        } else clearTimeout(t);
      },
      { threshold: 0.6 },
    );
    obs.observe(ref.current);
    return () => {
      clearTimeout(t);
      obs.disconnect();
    };
  }, [c.id, c.non_lu, shared.onVisible]);

  const like = async () => {
    if (!shared.authed) {
      shared.onLoginRequired(
        "Connectez-vous ou créez gratuitement un compte pour aimer ce commentaire.",
      );
      return;
    }
    if (liking) return;
    setLiking(true);
    const prev = c;
    setC({
      ...c,
      jai_like: !c.jai_like,
      likes: Math.max(0, c.likes + (c.jai_like ? -1 : 1)),
    }); // optimiste
    try {
      const res = await apiFetch(`/challenge/commentaire/${c.id}/like`, {
        method: "POST",
      });
      if (res?.statut === 200)
        setC((p) => ({
          ...p,
          jai_like: !!res.liked,
          likes: Number(res.likes) || 0,
        }));
      else {
        setC(prev);
        toast.error(res?.message || "Action impossible.");
      }
    } catch {
      setC(prev);
      toast.error("Erreur de connexion.");
    } finally {
      setLiking(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    const ok = await shared.onDelete(c.id, isReply);
    if (!ok) {
      setDeleting(false);
      setConfirming(false);
    }
  };

  const badges = (
    <>
      {c.est_createur && (
        <span className="rounded-full bg-orange-700 px-2 py-0.5 text-[10px] font-bold text-white">
          Créateur du challenge
        </span>
      )}
      {c.interpelle && (
        <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700">
          <AtSign size={10} /> Créateur interpellé
        </span>
      )}
      {c.non_lu && (
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-white">
          Nouveau
        </span>
      )}
    </>
  );

  return (
    <div ref={ref} className="flex gap-2.5">
      <Link href={profil(c.auteur)} className="shrink-0">
        <Avatar
          pp={c.auteur.pp}
          name={c.auteur.nom_complet}
          size={small ? 30 : 36}
        />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <Link
            href={profil(c.auteur)}
            className="max-w-full truncate text-[13px] font-semibold text-slate-900 hover:underline"
          >
            {c.auteur.nom_complet}
          </Link>
          {badges}
        </div>

        {sticker ? (
          <StickerView sticker={sticker} size={72} />
        ) : (
          <div className="inline-block max-w-full rounded-2xl bg-slate-100 px-3.5 py-2.5">
            {c.reply_to && (
              <span className="text-xs font-semibold text-orange-700">
                ↳ {c.reply_to.nom_complet}{" "}
              </span>
            )}
            <ExpandableText
              lines={5}
              className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700"
            >
              {c.contenu ?? ""}
            </ExpandableText>
          </div>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-slate-500">
          <span title={c.created_at}>{c.il_y_a}</span>
          <button
            onClick={like}
            disabled={liking}
            className={`inline-flex items-center gap-1 font-semibold transition ${c.jai_like ? "text-orange-700" : "hover:text-slate-800"}`}
          >
            <Heart size={14} className={c.jai_like ? "fill-orange-700" : ""} />
            {c.likes > 0 ? c.likes : "J'aime"}
          </button>
          <button
            onClick={onReply}
            className="font-semibold transition hover:text-slate-800"
          >
            Répondre
          </button>

          {c.peut_supprimer &&
            (confirming ? (
              <span className="inline-flex items-center gap-2">
                Supprimer ?
                <button
                  onClick={remove}
                  disabled={deleting}
                  className="font-bold text-red-600"
                >
                  {deleting ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    "Oui"
                  )}
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  disabled={deleting}
                  className="font-semibold"
                >
                  Non
                </button>
              </span>
            ) : (
              <button
                onClick={() => setConfirming(true)}
                aria-label="Supprimer"
                className="transition hover:text-red-600"
              >
                <Trash2 size={13} />
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────── commentaire principal + réponses
export default function ChallengeCommentThread({
  comment,
  sessionAt,
  shared,
  onSubmitReply,
}: {
  comment: CC;
  sessionAt: string | null;
  shared: Shared;
  onSubmitReply: (
    payload: ComposerPayload,
    parent: { id: number; replyToId: number },
  ) => Promise<CC | null>;
}) {
  const [count, setCount] = useState(comment.reponses);
  const [replies, setReplies] = useState<CC[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState<{ id: number; name: string } | null>(
    null,
  );

  const load = async (p: number) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(p) });
      if (sessionAt) q.set("depuis", sessionAt);
      const res = await apiFetch(
        `/challenge/commentaire/${comment.id}/reponses?${q}`,
        { method: "GET" },
      );
      if (res?.statut === 200) {
        setReplies((prev) =>
          p === 1
            ? res.data
            : [
                ...prev,
                ...res.data.filter((n: CC) => !prev.some((o) => o.id === n.id)),
              ],
        );
        setPage(p);
        setMore(!!res.has_more);
        setLoaded(true);
      } else toast.error("Impossible de charger les réponses.");
    } catch {
      toast.error("Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => {
    if (!show && !loaded) load(1);
    setShow((v) => !v);
  };

  const askReply = (id: number, name: string) => {
    if (!shared.authed)
      return shared.onLoginRequired(
        "Connectez-vous ou créez gratuitement un compte pour répondre à ce commentaire.",
      );
    setTarget({ id, name });
  };

  const submit = async (payload: ComposerPayload) => {
    if (!target) return false;
    const created = await onSubmitReply(payload, {
      id: comment.id,
      replyToId: target.id,
    });
    if (!created) return false;
    setCount((n) => n + 1);
    setTarget(null);
    setShow(true);
    if (loaded) setReplies((p) => [...p, created]);
    else load(1);
    return true;
  };

  const sharedReply: Shared = {
    ...shared,
    onDelete: async (id, isReply) => {
      const ok = await shared.onDelete(id, isReply);
      if (ok) {
        setReplies((p) => p.filter((r) => r.id !== id));
        setCount((n) => Math.max(0, n - 1));
      }
      return ok;
    },
  };

  return (
    <div>
      <Bubble
        comment={comment}
        shared={shared}
        onReply={() => askReply(comment.auteur.id, comment.auteur.nom_complet)}
      />

      {(count > 0 || target) && (
        <div className="ml-[18px] mt-2 border-l-2 border-slate-200 pl-3 sm:pl-4">
          {count > 0 && (
            <button
              onClick={toggle}
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-orange-700"
            >
              {show ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {show
                ? "Masquer les réponses"
                : `Voir ${count} réponse${count > 1 ? "s" : ""}`}
              {!show && comment.reponses_non_lues > 0 && (
                <span className="rounded-full bg-orange-700 px-1.5 text-[10px] text-white">
                  {comment.reponses_non_lues} nouvelle
                  {comment.reponses_non_lues > 1 ? "s" : ""}
                </span>
              )}
              {loading && <Loader2 size={12} className="animate-spin" />}
            </button>
          )}

          {show && (
            <div className="space-y-3">
              {replies.map((r) => (
                <Bubble
                  key={r.id}
                  comment={r}
                  small
                  isReply
                  shared={sharedReply}
                  onReply={() => askReply(r.auteur.id, r.auteur.nom_complet)}
                />
              ))}
              {more && (
                <button
                  onClick={() => load(page + 1)}
                  disabled={loading}
                  className="text-xs font-semibold text-orange-700 hover:underline disabled:opacity-60"
                >
                  {loading ? "Chargement..." : "Voir plus de réponses"}
                </button>
              )}
            </div>
          )}

          {target && (
            <div className="mt-3">
              <p className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>
                  En réponse à <b className="text-slate-700">{target.name}</b>
                </span>
                <button
                  onClick={() => setTarget(null)}
                  className="font-semibold hover:text-slate-800"
                >
                  Annuler
                </button>
              </p>
              <CommentComposer
                autoFocus
                placeholder={`Répondre à ${target.name}...`}
                onSubmit={submit}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
