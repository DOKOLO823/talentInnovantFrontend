"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Users } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import useDroitContact from "@/app/lib/useDroitContact";
import TalentSearchForm, {
  filtersToParams,
} from "@/app/components/entreprise/TalentSearchForm";
import TalentListCard from "@/app/components/entreprise/TalentListCard";
import {
  BandeauDroit,
  ContactModal,
} from "@/app/components/entreprise/TalentContact";
import { avatarOf } from "@/app/components/entreprise/TalentListCard";
import TopTalentsRow from "@/app/communaute/components/TopTalentsRow"; // adaptez le chemin
import BackToTop from "../BackToTop";

const mergeUnique = (prev: any[], incoming: any[]) => {
  const ids = new Set(prev.map((t) => t.id));
  return [...prev, ...incoming.filter((t) => !ids.has(t.id))];
};

export default function TalentsClient() {
  const router = useRouter();
  const droit = useDroitContact();

  const [talents, setTalents] = useState<any[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [aPlus, setAPlus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<any>(null);

  const charger = async (p: number) => {
    p === 1 ? setLoading(true) : setLoadingMore(true);
    setError(false);
    try {
      const res = await apiFetch(`/entreprise/talents/liste?page=${p}`, {
        method: "GET",
      });
      if (res?.statut !== 200) throw new Error("statut");
      const d = res.data;
      setTalents((prev) =>
        p === 1 ? d.talents : mergeUnique(prev, d.talents),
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
    <div className="max-w-full overflow-hidden space-y-8">
      {/* En-tête + recherche */}
      <div className="bg-white p-6 sm:p-8 mt-14 rounded-xl border border-gray-100 shadow-sm space-y-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Les Talents
          </h2>
          <p className="text-gray-500 mt-2">
            Recherchez un talent ou découvrez les profils les plus performants
            de la plateforme.
          </p>
          <BandeauDroit droit={droit} />
        </div>

        <TalentSearchForm
          requireCriteria
          onSubmit={(f) =>
            router.push(
              `/home-entreprise/Talents/recherche?${filtersToParams(f).toString()}`,
            )
          }
        />
      </div>

      {/* Talents récemment actifs */}
      <TopTalentsRow defaultOpen />

      {/* Tous les talents, par lots de 20 */}
      <section>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-orange-100 rounded-lg">
            <Users className="w-5 h-5 text-orange-700" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">
            Tous les talents{" "}
            {total !== null && `(${total.toLocaleString("fr-FR")})`}
          </h3>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-orange-700" />
            <p className="text-gray-500 font-medium">
              Chargement des profils...
            </p>
          </div>
        ) : error && talents.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500 mb-4">
              Impossible de charger les talents.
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
