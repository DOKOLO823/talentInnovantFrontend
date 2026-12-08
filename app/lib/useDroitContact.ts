"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/app/lib/api";

export type DroitContact = {
  autorise: boolean;
  raison: null | "non_certifie" | "aucun_challenge" | "non_entreprise";
  nombre_challenges: number;
  certification_demandee: boolean;
};

export default function useDroitContact(enabled: boolean = true) {
  const [droit, setDroit] = useState<DroitContact | null>(null);

  useEffect(() => {
    if (!enabled) return;
    apiFetch("/entreprise/droit-contact", { method: "GET" })
      .then((res) => {
        if (res?.statut === 200) setDroit(res.droit);
      })
      .catch(() => {});
  }, [enabled]);

  return droit;
}