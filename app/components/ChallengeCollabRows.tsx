"use client";

// Lignes « collaborateurs intéressés » et « collaborateurs qui aiment » d'une carte de challenge.

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import {
  CollabList,
  ListModal,
  Stack,
  ppUrl,
  PP,
} from "@/app/collaborateurs/components/CommonRows";

type Preview = { count: number; apercu: { id: number; pp?: string | null }[] };
type Lists = { interesses: any[]; likeurs: any[] };

// Une seule requête par challenge pour les deux modals
const cache = new Map<number, Promise<Lists | null>>();
function fetchLists(challengeId: number): Promise<Lists | null> {
  if (!cache.has(challengeId)) {
    cache.set(
      challengeId,
      apiFetch(`/challenge/collaborateurs/${challengeId}`, { method: "GET" })
        .then((res: any) => (res?.statut === 200 ? (res.data as Lists) : null))
        .catch(() => null),
    );
  }
  const p = cache.get(challengeId)!;
  p.then((v) => {
    if (!v) cache.delete(challengeId);
  });
  return p;
}

function Line({
  data,
  text,
  onClick,
}: {
  data: Preview;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg py-0.5 text-left hover:bg-gray-50 transition"
    >
      <Stack
        srcs={data.apercu.slice(0, 3).map((a) => ppUrl(a.pp))}
        fallback={PP}
      />
      <span className="line-clamp-2 text-[11px] leading-tight text-gray-700">
        <b className="text-orange-700">{data.count}</b> {text}
      </span>
    </button>
  );
}

export default function ChallengeCollabRows({
  challengeId,
  interesses,
  likeurs,
}: {
  challengeId: number;
  interesses?: Preview | null;
  likeurs?: Preview | null;
}) {
  const [open, setOpen] = useState<"interesses" | "likeurs" | null>(null);
  const [lists, setLists] = useState<Lists | null>(null);
  const [failed, setFailed] = useState(false);

  const nI = interesses?.count ?? 0;
  const nL = likeurs?.count ?? 0;
  if (nI <= 0 && nL <= 0) return null;

  const openModal = async (which: "interesses" | "likeurs") => {
    setOpen(which);
    if (lists) return;
    setFailed(false);
    const r = await fetchLists(challengeId);
    if (r) setLists(r);
    else setFailed(true);
  };

  const list = open ? lists?.[open] : null;

  return (
    <div className="w-full space-y-1">
      {nI > 0 && interesses && (
        <Line
          data={interesses}
          onClick={() => openModal("interesses")}
          text={`collaborateur${nI > 1 ? "s" : ""} ${nI > 1 ? "s'intéressent" : "s'intéresse"} à ce challenge`}
        />
      )}
      {nL > 0 && likeurs && (
        <Line
          data={likeurs}
          onClick={() => openModal("likeurs")}
          text={`collaborateur${nL > 1 ? "s" : ""} ${nL > 1 ? "aiment" : "aime"} ce challenge`}
        />
      )}

      {open && (
        <ListModal
          title={
            open === "interesses"
              ? "Collaborateurs intéressés par ce challenge"
              : "Collaborateurs qui aiment ce challenge"
          }
          onClose={() => setOpen(null)}
        >
          {failed ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Impossible de charger la liste.
            </p>
          ) : !list ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin text-orange-700" />
            </div>
          ) : list.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun collaborateur.
            </p>
          ) : (
            <CollabList list={list} />
          )}
        </ListModal>
      )}
    </div>
  );
}
