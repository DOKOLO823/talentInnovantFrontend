"use client";

// Lignes « collaborateurs / challenges en commun » + modals. Utilisé par la carte talent et le profil.

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import apifile from "@/app/lib/apifile";

export const PP = "/assets/images/pp2.png";
const CH = "/assets/images/innov.jpg";

type Communs = {
  collaborateurs: {
    id: number;
    nom: string;
    profession: string;
    ville?: string | null;
    pp?: string | null;
  }[];
  challenges: { id: number; titre: string; photo?: string | null }[];
};

// Une seule requête partagée par les deux lignes d'une même carte
const cache = new Map<number, Promise<Communs | null>>();
export function fetchCommuns(userId: number): Promise<Communs | null> {
  if (!cache.has(userId)) {
    cache.set(
      userId,
      apiFetch(`/reseau/communs/${userId}`, { method: "GET" })
        .then((res: any) =>
          res?.statut === 200 ? (res.data as Communs) : null,
        )
        .catch(() => null),
    );
  }
  const p = cache.get(userId)!;
  p.then((v) => {
    if (!v) cache.delete(userId);
  });
  return p;
}

export const ppUrl = (pp?: string | null) => (pp ? `${apifile}/${pp}` : PP);
const chUrl = (ph?: string | null) => (ph ? `${apifile}/${ph}` : CH);

export function Stack({
  srcs,
  fallback,
}: {
  srcs: string[];
  fallback: string;
}) {
  return (
    <span className="flex shrink-0 -space-x-2">
      {srcs.map((s, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={s}
          alt=""
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = fallback;
          }}
          className="h-5 w-5 md:h-6 md:w-6 rounded-full border-2 border-white bg-slate-100 object-cover"
        />
      ))}
    </span>
  );
}

function Row({
  srcs,
  fallback,
  label,
  onClick,
}: {
  srcs: string[];
  fallback: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-1.5 rounded-lg px-1 py-0.5 hover:bg-slate-50 transition"
    >
      <Stack srcs={srcs} fallback={fallback} />
      <span className="line-clamp-2 text-left text-[10px] md:text-[11px] leading-tight text-slate-600">
        {label}
      </span>
    </button>
  );
}

export function ListModal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[700] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />
        <motion.div
          initial={{ scale: 0.95, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.95, y: 16 }}
          className={`relative flex max-h-[80vh] w-full ${wide ? "max-w-3xl" : "max-w-sm"} flex-col rounded-2xl bg-white p-5 shadow-2xl text-left`}
        >
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="absolute right-3 top-3 rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
          <h3 className="mb-3 pr-8 text-base font-bold text-slate-900">
            {title}
          </h3>
          <div className="-mx-1 overflow-y-auto px-1">{children}</div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export function CollabList({ list }: { list: Communs["collaborateurs"] }) {
  return (
    <ul className="space-y-1">
      {list.map((c) => (
        <li key={c.id}>
          <Link
            href={`/profil-talent/${c.id}`}
            className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ppUrl(c.pp)}
              alt={c.nom}
              className="h-11 w-11 shrink-0 rounded-full object-cover bg-slate-100"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {c.nom}
              </p>
              <p className="truncate text-xs text-slate-600">{c.profession}</p>
              {c.ville && (
                <p className="truncate text-[11px] text-slate-500">{c.ville}</p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const label = (n: number, one: string, many: string) =>
  `${n} ${n > 1 ? many : one} en commun`;

/** Ligne « collaborateurs en commun » : modal avec la liste complète (chargée au clic). */
export function CommonCollabRow({
  userId,
  data,
  preloaded,
}: {
  userId: number;
  data?: { count: number; apercu: { id: number; pp?: string | null }[] };
  preloaded?: Communs["collaborateurs"] | null;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Communs["collaborateurs"] | null>(
    preloaded ?? null,
  );
  const [failed, setFailed] = useState(false);

  if (!data || data.count <= 0) return null;

  const openModal = async () => {
    setOpen(true);
    if (list) return;
    setFailed(false);
    const r = await fetchCommuns(userId);
    if (r) setList(r.collaborateurs);
    else setFailed(true);
  };

  return (
    <>
      <Row
        srcs={data.apercu.slice(0, 3).map((a) => ppUrl(a.pp))}
        fallback={PP}
        label={label(data.count, "collaborateur", "collaborateurs")}
        onClick={openModal}
      />
      {open && (
        <ListModal
          title="Collaborateurs en commun"
          onClose={() => setOpen(false)}
        >
          {failed ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Impossible de charger la liste.
            </p>
          ) : !list ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-orange-700" />
            </div>
          ) : (
            <CollabList list={list} />
          )}
        </ListModal>
      )}
    </>
  );
}

/** Ligne « challenges en commun » (en cours). */
export function CommonChallengesRow({
  userId,
  data,
}: {
  userId: number;
  data?: {
    count: number;
    apercu: { id: number; titre?: string | null; photo?: string | null }[];
  };
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<Communs["challenges"] | null>(null);
  const [failed, setFailed] = useState(false);

  if (!data || data.count <= 0) return null;

  const openModal = async () => {
    setOpen(true);
    if (list) return;
    setFailed(false);
    const r = await fetchCommuns(userId);
    if (r) setList(r.challenges);
    else setFailed(true);
  };

  return (
    <>
      <Row
        srcs={data.apercu.slice(0, 3).map((a) => chUrl(a.photo))}
        fallback={CH}
        label={label(data.count, "challenge", "challenges")}
        onClick={openModal}
      />
      {open && (
        <ListModal
          title="Challenges en commun visités"
          onClose={() => setOpen(false)}
        >
          {failed ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Impossible de charger la liste.
            </p>
          ) : !list ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-orange-700" />
            </div>
          ) : (
            <ul className="space-y-1">
              {list.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/challenge/${c.id}`}
                    className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={chUrl(c.photo)}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-lg object-cover bg-slate-100"
                    />
                    <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                      {c.titre}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </ListModal>
      )}
    </>
  );
}

/** Page de profil : ligne sous le statut de collaboration (rien si 0 collaborateur commun). */
export function ProfileCommunsRow({ userId }: { userId: number }) {
  const [list, setList] = useState<Communs["collaborateurs"] | null>(null);

  useEffect(() => {
    let off = false;
    setList(null);
    fetchCommuns(userId).then((r) => {
      if (!off && r) setList(r.collaborateurs);
    });
    return () => {
      off = true;
    };
  }, [userId]);

  if (!list || list.length === 0) return null;

  return (
    <div className="w-full md:w-auto max-w-xs cursor-pointer">
      <CommonCollabRow
        userId={userId}
        preloaded={list}
        data={{
          count: list.length,
          apercu: list.slice(0, 3).map((c) => ({ id: c.id, pp: c.pp })),
        }}
      />
    </div>
  );
}
