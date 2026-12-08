"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronDown, Loader2, Search } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import useDroitContact from "@/app/lib/useDroitContact";
import TalentSearchForm, {
  filtersToParams,
  paramsToFilters,
} from "@/app/components/entreprise/TalentSearchForm";
import TalentListCard, {
  avatarOf,
} from "@/app/components/entreprise/TalentListCard";
import {
  BandeauDroit,
  ContactModal,
} from "@/app/components/entreprise/TalentContact";
import BackToTop from "@/app/components/BackToTop";

const mergeUnique = (prev: any[], incoming: any[]) => {
  const ids = new Set(prev.map((t) => t.id));
  return [...prev, ...incoming.filter((t) => !ids.has(t.id))];
};

export default function TalentsRechercheClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const qs = sp.toString();
  const droit = useDroitContact();

  const [talents, setTalents] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [aPlus, setAPlus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const rid = useRef(0);

  const url = (p: number) => {
    const params = filtersToParams(paramsToFilters(new URLSearchParams(qs)));
    params.set("page", String(p));
    return `/entreprise/talents/recherche?${params.toString()}`;
  };

  // Nouvelle recherche : tout part de la page 1
  useEffect(() => {
    const id = ++rid.current;
    setLoading(true);
    setError(false);
    apiFetch(url(1), { method: "GET" })
      .then((res) => {
        if (id !== rid.current) return;
        if (res?.statut === 200) {
          setTalents(res.data.talents ?? []);
          setTotal(res.data.total ?? 0);
          setPage(1);
          setAPlus(!!res.data.a_plus);
        } else setError(true);
      })
      .catch(() => id === rid.current && setError(true))
      .finally(() => id === rid.current && setLoading(false));
  }, [qs]);

  const voirPlus = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await apiFetch(url(page + 1), { method: "GET" });
      if (res?.statut === 200) {
        setTalents((prev) => mergeUnique(prev, res.data.talents ?? []));
        setPage(page + 1);
        setAPlus(!!res.data.a_plus);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="max-w-full overflow-hidden space-y-6 mt-14">
      <Link
        href="/home-entreprise/Talents"
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-orange-700 transition"
      >
        <ArrowLeft size={18} /> Retour aux talents
      </Link>

      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Recherche de talents
        </h2>
        <BandeauDroit droit={droit} />
        <TalentSearchForm
          initial={paramsToFilters(sp)}
          submitting={loading}
          onSubmit={(f) =>
            router.push(
              `/home-entreprise/Talents/recherche?${filtersToParams(f).toString()}`,
            )
          }
        />
      </div>

      {!loading && !error && (
        <p className="text-sm font-semibold text-slate-700">
          {total.toLocaleString("fr-FR")} talent{total > 1 ? "s" : ""} trouvé
          {total > 1 ? "s" : ""}
        </p>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-orange-700" />
          <p className="text-gray-500 font-medium">Recherche en cours...</p>
        </div>
      ) : error ? (
        <p className="text-center text-sm text-red-500 py-16">
          Impossible de lancer la recherche. Réessayez dans un instant.
        </p>
      ) : talents.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center px-4">
          <Search size={48} className="text-slate-300 mb-2" />
          <p className="text-slate-400 font-medium">
            Aucun talent trouvé pour ces critères.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {talents.map((t) => (
              <TalentListCard
                key={t.id}
                talent={t}
                droit={droit}
                onContact={() => setSelected(t)}
              />
            ))}
          </div>

          {aPlus && (
            <div className="flex justify-center pt-2">
              <button
                onClick={voirPlus}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-700 border border-slate-300 rounded-xl text-sm font-bold hover:border-orange-500 hover:text-orange-700 transition-all active:scale-95 shadow-sm disabled:opacity-70"
              >
                {loadingMore ? (
                  <Loader2 size={18} className="animate-spin text-orange-700" />
                ) : (
                  <ChevronDown size={18} />
                )}
                {loadingMore ? "Chargement..." : "Voir plus"}
              </button>
            </div>
          )}
        </>
      )}

      {selected && (
        <ContactModal
          talent={{
            id: selected.id,
            name: selected.name,
            profession: selected.profession,
            avatar: avatarOf(selected.pp),
          }}
          onClose={() => setSelected(null)}
        />
      )}

      <BackToTop />
    </div>
  );
}
