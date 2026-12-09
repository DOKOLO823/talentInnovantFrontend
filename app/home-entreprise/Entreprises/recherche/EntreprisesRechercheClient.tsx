"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronDown, Loader2, Search } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import BackToTop from "@/app/components/BackToTop";
import EntrepriseSearchForm, {
  efiltersToParams,
  paramsToEfilters,
} from "@/app/components/entreprise/EntrepriseSearchForm";
import EntrepriseListCard from "@/app/components/entreprise/EntrepriseListCard";
import useAbonnements from "@/app/lib/useAbonnements";

const mergeUnique = (prev: any[], incoming: any[]) => {
  const ids = new Set(prev.map((e) => e.id));
  return [...prev, ...incoming.filter((e) => !ids.has(e.id))];
};

export default function EntreprisesRechercheClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const qs = sp.toString();

  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [aPlus, setAPlus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const rid = useRef(0);

  const { abonnes, pending, toggle } = useAbonnements(items.map((e) => e.id));

  const url = (p: number) => {
    const params = efiltersToParams(paramsToEfilters(new URLSearchParams(qs)));
    params.set("page", String(p));
    return `/entreprises/recherche?${params.toString()}`;
  };

  useEffect(() => {
    const id = ++rid.current;
    setLoading(true);
    setError(false);
    apiFetch(url(1), { method: "GET" })
      .then((res) => {
        if (id !== rid.current) return;
        if (res?.statut === 200) {
          setItems(res.data.entreprises ?? []);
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
        setItems((prev) => mergeUnique(prev, res.data.entreprises ?? []));
        setPage(page + 1);
        setAPlus(!!res.data.a_plus);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="max-w-full overflow-hidden space-y-6 mt-6 pb-10">
      <Link
        href="/home-entreprise/Entreprises"
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-orange-700 transition"
      >
        <ArrowLeft size={18} /> Retour aux entreprises
      </Link>

      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">
          Recherche d'entreprises
        </h2>
        <EntrepriseSearchForm
          initial={paramsToEfilters(sp)}
          submitting={loading}
          onSubmit={(f) =>
            router.push(
              `/home-entreprise/Entreprises/recherche?${efiltersToParams(f).toString()}`,
            )
          }
        />
      </div>

      {!loading && !error && (
        <p className="text-sm font-semibold text-slate-700">
          {total.toLocaleString("fr-FR")} entreprise{total > 1 ? "s" : ""}{" "}
          trouvée{total > 1 ? "s" : ""}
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
      ) : items.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center px-4">
          <Search size={48} className="text-slate-300 mb-2" />
          <p className="text-slate-400 font-medium">
            Aucune entreprise trouvée pour ces critères.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {items.map((e) => (
              <EntrepriseListCard
                key={e.id}
                e={e}
                abonne={abonnes.has(e.id)}
                pending={pending.has(e.id)}
                onToggle={toggle}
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

      <BackToTop />
    </div>
  );
}
