"use client";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import ChallengeCard from "../components/ChallengeCard";
import { ChallengeSkeletonCards } from "../components/ChallengeSkeleton";
import { ArrowUp, ChevronsDown, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "@/app/lib/api";
import { mapChallengeToCard } from "@/app/lib/mapChallengeCard";
import BackButton from "../components/BackButton";

type SubTab =
  | "mes_en_cours"
  | "mes_termines"
  | "favoris_en_cours"
  | "favoris_termines";

const TAB_ORDER: SubTab[] = [
  "mes_en_cours",
  "mes_termines",
  "favoris_en_cours",
  "favoris_termines",
];

// Route + clé de la réponse pour chaque onglet (lots de 20 côté serveur)
const TAB_API: Record<SubTab, { url: string; key: string }> = {
  mes_en_cours: { url: "/mes-challenges/en-cours", key: "mes_challenges" },
  mes_termines: {
    url: "/meschallenges/termines",
    key: "mes_challenges_termines",
  },
  favoris_en_cours: {
    url: "/challenges-suivis?statut=en_cours",
    key: "challenges",
  },
  favoris_termines: {
    url: "/challenges-suivis?statut=termines",
    key: "challenges",
  },
};

const TAB_INFO: Record<
  SubTab,
  {
    label: string;
    description: string;
    emptyTitle: string;
    emptyText: string;
    goTo: SubTab;
    goToLabel: string;
  }
> = {
  mes_en_cours: {
    label: "Mes participations en cours",
    description: "Les challenges auxquels vous participez actuellement.",
    emptyTitle: "Aucune participation en cours",
    emptyText: "Vous ne participez à aucun challenge en ce moment.",
    goTo: "mes_termines",
    goToLabel: "Voir mes participations terminées",
  },
  mes_termines: {
    label: "Mes participations terminées",
    description:
      "Les challenges auxquels vous avez participé et qui sont maintenant clos.",
    emptyTitle: "Aucune participation terminée",
    emptyText: "Vous n'avez participé à aucun challenge terminé.",
    goTo: "favoris_en_cours",
    goToLabel: "Voir mes favoris",
  },
  favoris_en_cours: {
    label: "Favoris en cours et à venir",
    description:
      "Les challenges que vous suivez et qui ont commencé ou qui vont bientôt commencer.",
    emptyTitle: "Aucun favori en cours ou à venir",
    emptyText:
      "Ajoutez un challenge à vos favoris depuis sa page pour le retrouver ici.",
    goTo: "favoris_termines",
    goToLabel: "Voir mes favoris terminés",
  },
  favoris_termines: {
    label: "Favoris terminés",
    description:
      "Les challenges que vous suiviez et qui sont maintenant terminés.",
    emptyTitle: "Aucun favori terminé",
    emptyText: "Aucun des challenges que vous suivez n'est terminé.",
    goTo: "mes_en_cours",
    goToLabel: "Voir mes participations en cours",
  },
};

type ListState = {
  items: any[];
  page: number;
  hasMore: boolean;
  total: number | null;
  loaded: boolean;
  loading: boolean; // première page (squelettes)
  loadingMore: boolean; // « charger plus »
  error: boolean;
};

const EMPTY_LIST: ListState = {
  items: [],
  page: 0,
  hasMore: false,
  total: null,
  loaded: false,
  loading: false,
  loadingMore: false,
  error: false,
};

// Même carte que l'accueil, avec le nombre de participants garanti dans tous les onglets
const toCard = (c: any) => ({
  ...mapChallengeToCard(c),
  participants: Number(c.participants_count ?? c.nombrecompetiteur ?? 0),
});

export default function MesChallengesPage() {
  const [activeTab, setActiveTab] = useState<SubTab>("mes_en_cours");
  const [searchQuery, setSearchQuery] = useState("");

  const [showNavbar, setShowNavbar] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [lists, setLists] = useState<Record<SubTab, ListState>>({
    mes_en_cours: EMPTY_LIST,
    mes_termines: EMPTY_LIST,
    favoris_en_cours: EMPTY_LIST,
    favoris_termines: EMPTY_LIST,
  });
  const listsRef = useRef(lists);
  listsRef.current = lists;

  // Compteurs des favoris (requêtes légères, avant même d'ouvrir l'onglet)
  const [favCounts, setFavCounts] = useState<{
    enCours: number | null;
    termines: number | null;
  }>({ enCours: null, termines: null });

  const { user, loading: authLoading, token } = useAuth();

  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/home");
    }
  }, [authLoading, user, router]);

  const scrollToTab = (tabName: string) => {
    if (tabsContainerRef.current) {
      const tabButton = tabsContainerRef.current.querySelector(
        `button[data-tab="${tabName}"]`,
      );
      if (tabButton) {
        tabButton.scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    }
  };

  const goToTab = (tab: SubTab) => {
    setActiveTab(tab);
    scrollToTab(tab);
  };

  // Charge une page (20 challenges) d'un onglet
  const loadList = useCallback(async (tab: SubTab, page: number) => {
    setLists((prev) => ({
      ...prev,
      [tab]: {
        ...prev[tab],
        loading: page === 1,
        loadingMore: page > 1,
        error: false,
      },
    }));

    try {
      const cfg = TAB_API[tab];
      const sep = cfg.url.includes("?") ? "&" : "?";
      const res = await apiFetch(`${cfg.url}${sep}page=${page}`, {
        method: "GET",
      });
      if (res?.statut !== 200) throw new Error("statut");

      const incoming: any[] = res[cfg.key] || [];

      setLists((prev) => {
        const cur = prev[tab];
        const ids = new Set(cur.items.map((c) => c.id));
        return {
          ...prev,
          [tab]: {
            items:
              page === 1
                ? incoming
                : [...cur.items, ...incoming.filter((c) => !ids.has(c.id))],
            page,
            hasMore: !!res.has_more,
            total: typeof res.total === "number" ? res.total : cur.total,
            loaded: true,
            loading: false,
            loadingMore: false,
            error: false,
          },
        };
      });
    } catch (error) {
      console.error("Erreur chargement challenges:", error);
      setLists((prev) => ({
        ...prev,
        [tab]: {
          ...prev[tab],
          loading: false,
          loadingMore: false,
          error: true,
        },
      }));
    }
  }, []);

  // Au démarrage : 1re page de « mes participations » (en cours et terminées) + compteurs des favoris
  useEffect(() => {
    if (!token) return;
    loadList("mes_en_cours", 1);
    loadList("mes_termines", 1);

    Promise.all([
      apiFetch("/challenges/suivis/nombre", { method: "GET" }),
      apiFetch("/challenges/suivis/nombre-termines", { method: "GET" }),
    ])
      .then(([enCours, termines]) => {
        setFavCounts({
          enCours: enCours?.nombre_challenges_suivis_en_cours ?? 0,
          termines: termines?.nombre_challenges_suivis_termines ?? 0,
        });
      })
      .catch(() => {});
  }, [token, loadList]);

  // Onglet favoris : 1re page chargée à la première visite
  useEffect(() => {
    if (!token) return;
    const cur = listsRef.current[activeTab];
    if (!cur.loaded && !cur.loading && !cur.error) {
      loadList(activeTab, 1);
    }
  }, [token, activeTab, loadList]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setShowNavbar(window.scrollY < lastScrollY);
      } else {
        setShowNavbar(true);
      }
      setShowBackToTop(window.scrollY > 300);
      setLastScrollY(window.scrollY);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const current = lists[activeTab];
  const isInitialLoading =
    !current.error &&
    (!current.loaded || current.loading) &&
    current.items.length === 0;

  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return current.items;
    return current.items.filter((c: any) => c.titre?.toLowerCase().includes(q));
  }, [current.items, searchQuery]);

  const countFor = (tab: SubTab): number | null => {
    const l = lists[tab];
    if (l.total !== null) return l.total;
    if (tab === "favoris_en_cours") return favCounts.enCours;
    if (tab === "favoris_termines") return favCounts.termines;
    return null;
  };

  const info = TAB_INFO[activeTab];
  const tabsTopPosition = showNavbar ? "top-16" : "top-0";

  const renderEmptyState = () => (
    <div className="text-center w-full py-20">
      <p className="text-gray-700 text-lg font-medium mb-2">
        {searchQuery.trim()
          ? `Aucun résultat pour « ${searchQuery.trim()} »`
          : info.emptyTitle}
      </p>
      {!searchQuery.trim() && (
        <p className="text-gray-500 text-sm mb-6">{info.emptyText}</p>
      )}
      {searchQuery.trim() && current.hasMore && (
        <p className="text-gray-500 text-sm mb-6">
          La recherche porte sur les challenges déjà affichés. Chargez-en
          davantage pour élargir la recherche.
        </p>
      )}
      <Button
        onClick={() => goToTab(info.goTo)}
        className="bg-orange-700 hover:bg-orange-800 text-white"
      >
        {info.goToLabel}
      </Button>
    </div>
  );

  return (
    <div className="pb-32">
      <div className="h-16" />
      <div className="ml-5">
        <BackButton m={1} />
      </div>

      {/* En-tête : titre + recherche */}
      <section className="bg-white px-5 sm:px-6 py-8 md:py-12 border-b border-gray-100">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-xl md:text-3xl font-bold text-gray-900 tracking-tight text-center md:text-left">
            Mes challenges
          </h1>
          <p className="mt-2 text-sm md:text-base text-gray-600 text-center md:text-left">
            Retrouvez ici les challenges auxquels vous participez et ceux que
            vous suivez.
          </p>

          <div className="max-w-xl mt-6 mx-auto md:mx-0">
            <Input
              placeholder="Rechercher un challenge par titre..."
              className="rounded-xl w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Onglets (sticky) avec compteurs */}
      <div
        className={cn(
          "sticky bg-white z-40 shadow max-w-7xl mx-auto md:px-8 lg:px-12 mt-4 transition-all duration-300",
          tabsTopPosition,
        )}
      >
        <div
          className="flex overflow-x-auto px-5 pt-3 gap-5 scrollbar-hide"
          ref={tabsContainerRef}
        >
          {TAB_ORDER.map((tab) => {
            const n = countFor(tab);
            return (
              <button
                key={tab}
                data-tab={tab}
                onClick={() => goToTab(tab)}
                className={cn(
                  "pb-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2",
                  activeTab === tab
                    ? "text-orange-700 border-orange-700 font-semibold"
                    : "text-gray-600 border-transparent hover:text-orange-600",
                )}
              >
                {TAB_INFO[tab].label}
                {n !== null && (
                  <span className="ml-1 font-semibold">({n})</span>
                )}
              </button>
            );
          })}
        </div>
        <p className="px-5 py-2 text-xs md:text-sm text-gray-500">
          {info.description}
        </p>
      </div>

      {/* Liste */}
      {isInitialLoading ? (
        <section className="px-5 mt-6 flex flex-wrap gap-6 justify-center max-w-8xl mx-auto">
          <ChallengeSkeletonCards count={4} />
        </section>
      ) : current.error && current.items.length === 0 ? (
        <section className="px-5 mt-6 text-center py-16">
          <p className="text-gray-500 mb-4">
            Impossible de charger les challenges.
          </p>
          <button
            onClick={() => loadList(activeTab, 1)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-orange-700 text-white rounded-xl font-bold hover:bg-orange-800 active:scale-95 transition-all"
          >
            <RotateCcw size={18} /> Réessayer
          </button>
        </section>
      ) : filteredChallenges.length > 0 ? (
        <>
          <section className="px-5 mt-6 flex flex-wrap gap-6 justify-center max-w-8xl mx-auto">
            {filteredChallenges.map((c: any) => (
              <ChallengeCard key={c.id} challenge={toCard(c)} />
            ))}
          </section>

          {/* Voir plus / fin de liste */}
          <div className="flex flex-col items-center mt-10 px-5">
            {current.hasMore ? (
              <button
                onClick={() => loadList(activeTab, current.page + 1)}
                disabled={current.loadingMore}
                className="flex items-center text-sm md:text-base gap-2 px-4 py-2 md:px-8 md:py-3 bg-white text-orange-700 border border-orange-700 rounded-xl font-bold hover:bg-orange-700 hover:text-white active:scale-95 transition-all disabled:opacity-70"
              >
                {current.loadingMore ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Chargement...
                  </>
                ) : (
                  <>
                    <ChevronsDown className="h-5 w-5" /> Charger plus de
                    challenges
                  </>
                )}
              </button>
            ) : (
              <p className="text-sm text-gray-500 text-center">
                C'est tout pour le moment : vous avez vu tous les challenges de
                cet onglet.
              </p>
            )}
            {current.error && (
              <p className="text-sm text-red-600 mt-3">
                Chargement impossible. Réessayez.
              </p>
            )}
          </div>
        </>
      ) : (
        <section className="px-5 mt-6 max-w-8xl mx-auto">
          {renderEmptyState()}
        </section>
      )}

      {showBackToTop && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={scrollToTop}
          className="fixed bottom-24 right-5 z-50 p-3 bg-orange-700 text-white rounded-full shadow-lg hover:bg-orange-800"
        >
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </div>
  );
}
