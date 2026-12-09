"use client";

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiFetch } from "@/app/lib/api";

export default function useAbonnements(ids: number[]) {
  const [abonnes, setAbonnes] = useState<Set<number>>(new Set());
  const [pending, setPending] = useState<Set<number>>(new Set());
  const connus = useRef<Set<number>>(new Set());
  const cle = ids.join(",");

  useEffect(() => {
    const nouveaux = ids.filter((id) => !connus.current.has(id));
    if (nouveaux.length === 0) return;
    nouveaux.forEach((id) => connus.current.add(id));
    apiFetch(`/entreprise/abonnements/etats?ids=${nouveaux.join(",")}`, { method: "GET" })
      .then((res) => {
        if (res?.statut === 200)
          setAbonnes((prev) => new Set([...prev, ...(res.abonnes as number[])]));
        else nouveaux.forEach((id) => connus.current.delete(id));
      })
      .catch(() => nouveaux.forEach((id) => connus.current.delete(id)));
  }, [cle]);

  const toggle = async (entrepriseId: number) => {
    if (pending.has(entrepriseId)) return;
    const etaitAbonne = abonnes.has(entrepriseId);

    const regler = (v: boolean) =>
      setAbonnes((prev) => {
        const n = new Set(prev);
        v ? n.add(entrepriseId) : n.delete(entrepriseId);
        return n;
      });

    regler(!etaitAbonne); // effet immédiat
    setPending((p) => new Set(p).add(entrepriseId));
    try {
      const res = await apiFetch("/entreprise/abonnement/toggle", {
        method: "POST",
        body: JSON.stringify({ entreprise_id: entrepriseId }),
      });
      if (res?.statut === 200) {
        regler(!!res.abonne);
        toast.success(
          res.abonne ? "Vous êtes abonné à cette entreprise." : "Désabonnement réussi.",
        );
      } else {
        regler(etaitAbonne);
        toast.error(res?.message || "Action impossible.");
      }
    } catch {
      regler(etaitAbonne);
      toast.error("Erreur réseau.");
    } finally {
      setPending((p) => {
        const n = new Set(p);
        n.delete(entrepriseId);
        return n;
      });
    }
  };

  return { abonnes, pending, toggle };
}