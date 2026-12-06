"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, Loader2, Users } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import apifile from "@/app/lib/apifile";
import Link from "next/link";

interface Abonne {
  id: number;
  nom: string;
  pp: string | null;
  profession: string;
  statut?: string;
}

export default function AbonnesModal({
  isOpen,
  onClose,
  statut,
}: {
  isOpen: boolean;
  onClose: () => void;
  statut?: string;
}) {
  const [abonnes, setAbonnes] = useState<Abonne[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError(false);
    apiFetch("/entreprise/abonnes", { method: "GET" })
      .then((res) => {
        if (res?.statut === 200) setAbonnes(res.abonnes ?? []);
        else setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b bg-slate-50/50 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Users size={20} className="text-orange-700" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Vos abonnés</h2>
              {!loading && !error && (
                <p className="text-xs text-slate-500">
                  {abonnes.length} abonné{abonnes.length > 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full transition-colors"
            aria-label="Fermer"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="animate-spin text-orange-700" size={32} />
              <p className="text-sm text-slate-500">Chargement...</p>
            </div>
          ) : error ? (
            <p className="text-center text-sm text-red-500 py-16 px-6">
              Impossible de charger la liste des abonnés.
            </p>
          ) : abonnes.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-16 px-6">
              Vous n'avez pas encore d'abonnés.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {abonnes.map((a) => {
                const contenu = (
                  <>
                    <img
                      src={
                        a.pp ? `${apifile}/${a.pp}` : "/assets/images/pp2.png"
                      }
                      alt={a.nom}
                      className="w-11 h-11 rounded-full object-cover border border-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {a.nom}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {a.profession}
                      </p>
                    </div>
                  </>
                );

                return a.statut === "talent" ? (
                  <li key={a.id}>
                    <Link
                      href={`/profil-talent/${a.id}`}
                      onClick={onClose}
                      className="flex items-center gap-4 px-6 py-3 hover:bg-orange-50/60 transition-colors"
                    >
                      {contenu}
                    </Link>
                  </li>
                ) : (
                  <li key={a.id}>
                    <Link
                      href={`/profil-entreprise/${a.id}`}
                      onClick={onClose}
                      className="flex items-center gap-4 px-6 py-3 hover:bg-orange-50/60 transition-colors"
                    >
                      {contenu}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.div>
    </div>
  );
}
