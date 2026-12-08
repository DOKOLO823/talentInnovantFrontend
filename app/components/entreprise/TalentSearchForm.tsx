"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Loader2, Search } from "lucide-react";
import domaines from "@/domaines.json";

export type Filters = {
  query: string;
  searchBy: string;
  domaine: string;
  region: string;
  ville: string;
};

export const EMPTY_FILTERS: Filters = {
  query: "",
  searchBy: "nom",
  domaine: "",
  region: "",
  ville: "",
};

export const filtersToParams = (f: Filters) => {
  const p = new URLSearchParams();
  if (f.query.trim()) {
    p.set("query", f.query.trim());
    p.set("searchBy", f.searchBy);
  }
  if (f.domaine) p.set("domaine", f.domaine);
  if (f.region) p.set("region", f.region);
  if (f.ville) p.set("ville", f.ville);
  return p;
};

export const paramsToFilters = (p: URLSearchParams): Filters => ({
  query: p.get("query") ?? "",
  searchBy: p.get("searchBy") ?? "nom",
  domaine: p.get("domaine") ?? "",
  region: p.get("region") ?? "",
  ville: p.get("ville") ?? "",
});

export const hasCriteria = (f: Filters) =>
  !!(f.query.trim() || f.domaine || f.region || f.ville);

const CAMEROON_GEO: Record<string, string[]> = {
  Adamaoua: ["Ngaoundéré", "Tignère", "Meiganga", "Banyo", "Tibati"],
  Centre: ["Yaoundé", "Obala", "Mfou", "Mbalmayo", "Akonolinga", "Eseka"],
  Est: ["Bertoua", "Batouri", "Garoua-Boulaï", "Abong-Mbang"],
  "Extrême-Nord": ["Maroua", "Kousseri", "Mokolo", "Mora", "Yagoua"],
  Littoral: ["Douala", "Nkongsamba", "Edea", "Manjo", "Loum"],
  Nord: ["Garoua", "Guider", "Poli", "Figuil"],
  "Nord-Ouest": ["Bamenda", "Kumbo", "Ndop", "Wum"],
  Ouest: ["Bafoussam", "Dschang", "Foumban", "Bangangté", "Mbouda", "Baham"],
  Sud: ["Ebolowa", "Kribi", "Ambam", "Sangmelima"],
  "Sud-Ouest": ["Buea", "Limbe", "Kumba", "Mamfe", "Tiko"],
};

const SEARCH_BY = [
  { value: "nom", label: "Nom" },
  { value: "profession", label: "Profession" },
  { value: "competence", label: "Compétence" },
];

const selectClass =
  "w-full pl-3 pr-9 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white appearance-none disabled:opacity-50 truncate transition";

export default function TalentSearchForm({
  initial = EMPTY_FILTERS,
  onSubmit,
  submitting = false,
  requireCriteria = false,
}: {
  initial?: Filters;
  onSubmit: (f: Filters) => void;
  submitting?: boolean;
  requireCriteria?: boolean;
}) {
  const [f, setF] = useState<Filters>(initial);
  const [msg, setMsg] = useState("");

  useEffect(() => setF(initial), [JSON.stringify(initial)]);

  const lancer = () => {
    if (requireCriteria && !hasCriteria(f)) {
      setMsg("Renseignez au moins un critère pour lancer la recherche.");
      return;
    }
    setMsg("");
    onSubmit(f);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 md:p-5 space-y-4">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder={`Rechercher par ${f.searchBy}...`}
            className="w-full py-3 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-orange-500 transition"
            value={f.query}
            onChange={(e) => setF({ ...f, query: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && lancer()}
          />
        </div>
        <div className="flex p-1 bg-slate-100 rounded-xl w-full lg:w-auto">
          {SEARCH_BY.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setF({ ...f, searchBy: t.value })}
              className={`flex-1 lg:flex-none px-3 md:px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                f.searchBy === t.value
                  ? "bg-white text-orange-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="relative col-span-2 md:col-span-1">
          <select
            className={selectClass}
            value={f.domaine}
            onChange={(e) => setF({ ...f, domaine: e.target.value })}
          >
            <option value="">Tous les domaines</option>
            {domaines.map((d: any) => (
              <option key={d.id} value={d.id}>
                {d.nom}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        <div className="relative">
          <select
            className={selectClass}
            value={f.region}
            onChange={(e) => setF({ ...f, region: e.target.value, ville: "" })}
          >
            <option value="">Région</option>
            {Object.keys(CAMEROON_GEO).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        <div className="relative">
          <select
            className={selectClass}
            value={f.ville}
            disabled={!f.region}
            onChange={(e) => setF({ ...f, ville: e.target.value })}
          >
            <option value="">Ville</option>
            {f.region &&
              CAMEROON_GEO[f.region].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        <button
          type="button"
          onClick={lancer}
          disabled={submitting}
          className="col-span-2 md:col-span-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 bg-orange-700 text-white rounded-xl text-sm font-bold hover:bg-orange-800 transition-all active:scale-95 shadow-sm disabled:opacity-70"
        >
          {submitting ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Search size={18} />
          )}
          {submitting ? "Recherche..." : "Rechercher"}
        </button>
      </div>

      {msg && <p className="text-xs font-medium text-orange-700">{msg}</p>}
    </section>
  );
}
