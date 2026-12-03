"use client";

import { useEffect, useRef } from "react";
import { apiFetch } from "@/app/lib/api";
import { getProvenanceParam, getVisitorId } from "@/lib/provenance";

// Ancien format (lecture seule) : [15, 22]  -> challenge vu, mode inconnu
const LEGACY_KEY = "ti_viewed_challenges";
// Nouveau format : ["15:a", "15:u7"]  -> a = visite déconnectée, uN = visite connectée du compte N
const KEY = "ti_views_v2";
const MAX = 600;

const readList = (k: string): any[] => {
  try {
    const a = JSON.parse(localStorage.getItem(k) || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
};
const readV2 = (): string[] => readList(KEY).map(String);
const legacyHas = (id: number) => readList(LEGACY_KEY).map(Number).includes(id);
const remember = (entry: string) => {
  try {
    const list = readV2().filter((x) => x !== entry);
    list.push(entry);
    localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch {
    /* storage plein ou bloqué : on ignore */
  }
};
const currentUserId = (): number | null => {
  try {
    const raw = localStorage.getItem("auth");
    const id = raw ? JSON.parse(raw)?.user?.id : null;
    return id ? Number(id) : null;
  } catch {
    return null;
  }
};

export function useChallengeView({
  challengeId,
  enabled,
  onCounted,
}: {
  challengeId?: string | number;
  enabled: boolean;
  onCounted?: (nombrevues: number) => void;
}) {
  const handledRef = useRef<string | null>(null);
  const callbackRef = useRef(onCounted);
  callbackRef.current = onCounted;

  useEffect(() => {
    if (!enabled || !challengeId) return;

    const id = Number(challengeId);
    const uid = currentUserId();
    const mode = uid ? `u${uid}` : "a";
    const entry = `${id}:${mode}`;

    const guard = `${id}:${mode}`;
    if (handledRef.current === guard) return; // un envoi par chargement de page (strict mode)
    handledRef.current = guard;

    const v2 = readV2();
    if (v2.includes(entry)) return; // visite déjà enregistrée pour CE mode et CE compte

    const anonSeen = v2.includes(`${id}:a`) || legacyHas(id);
    if (!uid && anonSeen) return; // visiteur déconnecté déjà compté
    // Connecté après une visite déconnectée (ou ancienne entrée) : on rattrape, sans doublon côté serveur
    const rattrapage = !!uid && anonSeen;

    apiFetch(`/challenge/vue/${id}`, {
      method: "POST",
      body: JSON.stringify({ p: getProvenanceParam(challengeId), visiteur: getVisitorId(), rattrapage }),
    })
      .then((res: any) => {
        if (res?.statut === 200) {
          // Le mode mémorisé est celui que le SERVEUR a constaté (jeton expiré = déconnecté)
          remember(res.connecte && uid ? entry : `${id}:a`);
          if (typeof res.nombrevues === "number") callbackRef.current?.(res.nombrevues);
        } else {
          handledRef.current = null; // rien n'est mémorisé : nouvelle tentative à la prochaine consultation
        }
      })
      .catch(() => {
        handledRef.current = null;
      });
  }, [challengeId, enabled]);
}