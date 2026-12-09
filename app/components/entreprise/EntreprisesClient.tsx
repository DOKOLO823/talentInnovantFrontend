"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronDown, Loader2 } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import BackToTop from "@/app/components/BackToTop";
import EntrepriseSearchForm, {
  efiltersToParams,
} from "@/app/components/entreprise/EntrepriseSearchForm";
import EntrepriseListCard from "@/app/components/entreprise/EntrepriseListCard";
import TopEntreprisesRow from "@/app/communaute/components/TopEntreprisesRow"; // adaptez le chemin
import useAbonnements from "@/app/lib/useAbonnements";

const mergeUnique = (prev: any[], incoming: any[]) => {
  const ids = new Set(prev.map((e) => e.id));
  return [...prev, ...incoming.filter((e) => !ids.has(e.id))];
};

export default function EntreprisesClient() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [aPlus, setAPlus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const { abonnes, pending, toggle } = useAbonnements(items.map((e) => e.id));

  const charger = async (p: number) => {
    p === 1 ? setLoading(true) : setLoadingMore(true);
    setError(false);
    try {
      const res = await apiFetch(`/entreprises/liste?page=${p}`, {
        method: "GET",
      });
      if (res?.statut !== 200) throw new Error("statut");
      const d = res.data;
      setItems((prev) =>
        p === 1 ? d.entreprises : mergeUnique(prev, d.entreprises),
      );
      if (p === 1) setTotal(d.total);
      setPage(p);
      setAPlus(!!d.a_plus);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("auth")) {
      router.push("/auth/login");
      return;
    }
    charger(1);
  }, []);

  return (
    <div className="max-w-full overflow-hidden space-y-8 pb-10">
      <div className="bg-white p-6 sm:p-8 mt-6 rounded-xl border border-gray-100 shadow-sm space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            Les Entreprises
          </h2>
          <p className="text-gray-500 mt-2 text-lg">
            Recherchez une entreprise ou découvrez les leaders de l'innovation.
          </p>
        </div>
        <EntrepriseSearchForm
          requireCriteria
          onSubmit={(f) =>
            router.push(
              `/home-entreprise/Entreprises/recherche?${efiltersToParams(f).toString()}`,
            )
          }
        />
      </div>

      <TopEntreprisesRow defaultOpen />

      <section>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-orange-100 rounded-lg">
            <Building2 className="w-5 h-5 text-orange-700" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">
            Toutes les entreprises{" "}
            {total !== null && `(${total.toLocaleString("fr-FR")})`}
          </h3>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-orange-700" />
            <p className="text-gray-500 font-medium">
              Chargement des entreprises...
            </p>
          </div>
        ) : error && items.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500 mb-4">
              Impossible de charger les entreprises.
            </p>
            <button
              onClick={() => charger(1)}
              className="px-6 py-3 bg-orange-700 text-white rounded-xl font-bold hover:bg-orange-800"
            >
              Réessayer
            </button>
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
              <div className="flex justify-center mt-8">
                <button
                  onClick={() => charger(page + 1)}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-700 border border-slate-300 rounded-xl text-sm font-bold hover:border-orange-500 hover:text-orange-700 transition-all active:scale-95 shadow-sm disabled:opacity-70"
                >
                  {loadingMore ? (
                    <Loader2
                      size={18}
                      className="animate-spin text-orange-700"
                    />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                  {loadingMore ? "Chargement..." : "Voir plus"}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <BackToTop />
    </div>
  );
}
