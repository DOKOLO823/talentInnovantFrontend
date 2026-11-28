"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Eye,
  Users,
  Rocket,
  Target,
  Share2,
  MousePointerClick,
  UserCheck,
  Loader2,
  Printer,
  LayoutDashboard,
  Info,
} from "lucide-react";
import toast from "react-hot-toast";
import { apiFetch } from "@/app/lib/api";
import apifile from "@/app/lib/apifile";
import ProvenanceBadge from "@/app/components/ProvenanceBadge";
import TalentCard from "@/app/components/entreprise/TalentCard";

const ORANGE = "#E65C00";
const PIE_COLORS = [
  "#E65C00",
  "#111111",
  "#FF8A3D",
  "#4B5563",
  "#FFB380",
  "#9CA3AF",
  "#7A3000",
  "#D1D5DB",
];

type Slice = { name: string; value: number };
type ProvRow = { provenance: string; count: number };

const nf = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
const pct = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : `${v}%`;
const fmtDate = (d?: string | null) =>
  d
    ? new Date(d).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";
const topN = (d: Slice[], n = 7): Slice[] => {
  if (d.length <= n) return d;
  return [
    ...d.slice(0, n),
    { name: "Autres", value: d.slice(n).reduce((s, x) => s + x.value, 0) },
  ];
};

/* ───────── Briques d'affichage ───────── */

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <span className="w-1 h-5 rounded-full" style={{ background: ORANGE }} />
        <div>
          <h3 className="text-base md:text-lg font-bold text-slate-900">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Card({
  title,
  help,
  children,
  className = "",
}: {
  title?: string;
  help?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`ti-avoid-break bg-white border border-slate-200 rounded-xl p-4 md:p-5 shadow-sm ${className}`}
    >
      {title && (
        <h4 className="text-sm font-bold text-slate-800 mb-3">{title}</h4>
      )}
      {help && (
        <p className="ti-no-print text-[11px] text-slate-500 leading-snug -mt-2 mb-3">
          {help}
        </p>
      )}
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  help,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  help?: string;
  icon: any;
}) {
  return (
    <div className="ti-avoid-break bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            {label}
          </p>
          <p className="text-2xl md:text-3xl font-bold text-slate-900 mt-1">
            {value}
          </p>
        </div>
        <div className="p-2 bg-orange-50 rounded-lg shrink-0">
          <Icon size={18} style={{ color: ORANGE }} />
        </div>
      </div>
      {hint && (
        <p className="text-[11px] text-slate-500 mt-2 leading-snug">{hint}</p>
      )}

      {help && (
        <p className="ti-no-print text-[11px] text-slate-400 mt-1 leading-snug">
          {help}
        </p>
      )}
    </div>
  );
}

const Empty = () => (
  <p className="text-sm text-slate-400 py-8 text-center">
    Aucune donnée pour le moment.
  </p>
);

function LineCard({
  title,
  data,
  label,
  help,
}: {
  title: string;
  data: { day: string; full_date: string; count: number }[];
  label: string;
  help?: string;
}) {
  return (
    <Card title={title} help={help}>
      {data.length === 0 ? (
        <Empty />
      ) : (
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#f1f5f9"
              />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 11 }}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748b", fontSize: 11 }}
              />
              <Tooltip
                formatter={(v: any) => [v, label]}
                labelFormatter={(_: any, p: any) =>
                  fmtDate(p?.[0]?.payload?.full_date)
                }
                contentStyle={{
                  borderRadius: 8,
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,.1)",
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke={ORANGE}
                strokeWidth={2.5}
                dot={data.length <= 31 ? { r: 3, fill: ORANGE } : false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

function PieCard({
  title,
  data,
  help,
}: {
  title: string;
  data: Slice[];
  help?: string;
}) {
  const total = data.reduce((s, x) => s + x.value, 0);
  const shown = topN(data);
  return (
    <Card title={title} help={help}>
      {total === 0 ? (
        <Empty />
      ) : (
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={shown}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="45%"
                innerRadius={50}
                outerRadius={78}
                paddingAngle={3}
                isAnimationActive={false}
              >
                {shown.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: any, n: any) => [
                  `${v} (${Math.round((Number(v) / total) * 100)}%)`,
                  n,
                ]}
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                wrapperStyle={{ fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

function ProvenanceCard({
  title,
  rows,
  unit,
  help,
}: {
  title: string;
  rows: ProvRow[];
  unit: string;
  help?: string;
}) {
  const total = rows.reduce((s, r) => s + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Card title={title} help={help}>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.provenance}>
            <div className="flex items-center justify-between text-sm">
              <ProvenanceBadge
                provenance={r.provenance}
                size={18}
                className="font-semibold text-slate-800"
              />
              <span className="text-slate-700">
                <b>{nf(r.count)}</b> {unit}
                {total > 0 && (
                  <span className="text-slate-400">
                    {" "}
                    · {Math.round((r.count / total) * 100)}%
                  </span>
                )}
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(r.count / max) * 100}%`,
                  background: ORANGE,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ConnectesCard({
  connectes,
  deconnectes,
}: {
  connectes: number;
  deconnectes: number;
}) {
  const total = connectes + deconnectes;
  const pc = total > 0 ? Math.round((connectes / total) * 100) : 0;
  return (
    <Card
      title="Vues : connectés / déconnectés"
      help="Connectés : visiteurs ayant un compte TALENT INNOVANT et identifiés. Déconnectés : visiteurs sans compte ou non identifiés (ils restent anonymes)."
    >
      {total === 0 ? (
        <Empty />
      ) : (
        <>
          <div className="h-3 rounded-full overflow-hidden bg-slate-200 flex">
            <div style={{ width: `${pc}%`, background: ORANGE }} />
          </div>
          <div className="flex justify-between text-xs mt-3 text-slate-700">
            <span>
              <b style={{ color: ORANGE }}>{nf(connectes)}</b> connectés ({pc}%)
            </span>
            <span>
              <b>{nf(deconnectes)}</b> déconnectés ({100 - pc}%)
            </span>
          </div>
        </>
      )}
    </Card>
  );
}

/* ───────── Taux de conversion réel (externe) — mise à jour optimiste ───────── */

function InscritsCard({
  challengeId,
  distincts,
  saved,
  onSaved,
}: {
  challengeId: number;
  distincts: number;
  saved: number | null;
  onSaved: (n: number | null) => void;
}) {
  const [draft, setDraft] = useState(saved === null ? "" : String(saved));
  const [saving, setSaving] = useState(false);

  const n = draft.trim() === "" ? null : Number(draft);
  const valid = n !== null && Number.isInteger(n) && n >= 0; // renseigné, entier, positif
  const unchanged = n === saved;
  const taux =
    valid && distincts > 0 ? Math.round((n / distincts) * 1000) / 10 : null;

  const save = async () => {
    if (!valid || unchanged || saving) return;
    const previous = saved;
    onSaved(n); // optimiste : le taux est recalculé immédiatement
    setSaving(true);
    try {
      const res = await apiFetch(
        `/challenge/inscrits-externes/${challengeId}`,
        {
          method: "POST",
          body: JSON.stringify({ nombre: n }),
        },
      );
      if (res?.statut === 200) {
        toast.success("Chiffre enregistré");
      } else {
        onSaved(previous); // retour arrière
        setDraft(previous === null ? "" : String(previous));
        toast.error(res?.message || "Enregistrement impossible");
      }
    } catch {
      onSaved(previous);
      setDraft(previous === null ? "" : String(previous));
      toast.error("Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      title="Taux de conversion réel"
      help="Part des talents ayant confirmé leur redirection qui se sont réellement inscrits sur votre plateforme. Vous seul connaissez ce chiffre : saisissez-le et le taux est calculé."
      className="md:col-span-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div>
          <p className="text-4xl font-bold" style={{ color: ORANGE }}>
            {pct(taux)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {n !== null && valid
              ? `${nf(n)} inscrit(s) pour ${nf(distincts)} visiteur(s) distinct(s) ayant confirmé`
              : "Renseignez le nombre d'inscrits pour calculer le taux."}
            {!unchanged && valid && (
              <span className="text-orange-700"> (non enregistré)</span>
            )}
          </p>
        </div>
        <div className="ti-no-print flex-1 sm:max-w-sm">
          <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Inscrits sur votre plateforme (venus de TALENT INNOVANT)
          </label>
          <div className="flex gap-2 mt-1">
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              className={`flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-200 ${draft.trim() !== "" && !valid ? "border-red-400" : "border-slate-300"}`}
              placeholder="Ex : 12"
            />
            <button
              onClick={save}
              disabled={!valid || unchanged || saving}
              className="px-4 py-2 rounded-lg bg-orange-700 text-white text-sm font-bold disabled:opacity-40 flex items-center gap-2"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}{" "}
              Enregistrer
            </button>
          </div>
          {draft.trim() !== "" && !valid && (
            <p className="text-[11px] text-red-600 mt-1">
              Saisissez un nombre entier positif.
            </p>
          )}
          <p className="text-[11px] text-slate-400 mt-1">
            Seul vous connaissez ce chiffre. Il est modifiable à tout moment et
            le taux est recalculé aussitôt.
          </p>
        </div>
      </div>
    </Card>
  );
}

/* ───────── Liste des visiteurs distincts (pagination progressive) ───────── */

function VisiteursList({
  challengeId,
  total,
  titre,
}: {
  challengeId: number;
  total: number;
  titre?: string;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);
  const pageRef = useRef(0);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setErr(false);
    try {
      const next = pageRef.current + 1;
      const res = await apiFetch(
        `/challenge/visiteurs-externes/${challengeId}?page=${next}&per_page=12`,
      );
      if (res?.statut === 200) {
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.id));
          return [
            ...prev,
            ...res.data.items.filter((x: any) => !seen.has(x.id)),
          ];
        });
        pageRef.current = next;
        setHasMore(!!res.data.has_more);
      } else setErr(true);
    } catch {
      setErr(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [challengeId]);

  useEffect(() => {
    load();
  }, [load]);

  const contact = (t: any) => {
    // À remplacer par votre modal/flux de contact existant de l'espace entreprise si besoin
    if (t.email)
      window.location.href = `mailto:${t.email}?subject=${encodeURIComponent("Votre intérêt pour le challenge " + (titre || ""))}`;
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-slate-800">
        {nf(total)} visiteur{total > 1 ? "s" : ""} ayant manifesté leur intérêt
      </p>
      <div className="ti-no-print">
        {items.length === 0 && !loading && !err && <Empty />}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((t) => (
            <TalentCard
              key={t.id}
              talent={{
                id: t.id,
                name: t.nom,
                avatar: t.pp ? `${apifile}/${t.pp}` : "/assets/images/pp2.png",
                profession: t.profession || "Innovateur",
                points: t.points,
                domaine: t.domaine,
                provenance: t.provenance,
              }}
              onContact={() => contact(t)}
            />
          ))}
        </div>
        {err && (
          <p className="text-sm text-red-600 text-center mt-3">
            Chargement impossible.{" "}
            <button className="underline" onClick={load}>
              Réessayer
            </button>
          </p>
        )}
        {hasMore && items.length > 0 && !err && (
          <div className="flex justify-center mt-4">
            <button
              onClick={load}
              disabled={loading}
              className="px-5 py-2 rounded-lg border border-orange-700 text-orange-700 text-sm font-bold hover:bg-orange-50 disabled:opacity-50 flex items-center gap-2"
            >
              {loading && <Loader2 size={14} className="animate-spin" />} Voir
              plus
            </button>
          </div>
        )}
        {loading && items.length === 0 && (
          <div className="py-10 flex justify-center">
            <Loader2 className="animate-spin text-orange-700" />
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────── Composant principal ───────── */

export default function ChallengeAnalytics({
  challengeId,
  isExternal,
  titre,
}: {
  challengeId: number;
  isExternal: boolean;
  titre?: string;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [generatedAt, setGeneratedAt] = useState("");
  const [subTab, setSubTab] = useState("overview");

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);
      const res = await apiFetch(`/challenge/statistiques/${challengeId}`, {
        method: "GET",
      });
      if (res?.statut === 200) setData(res.data);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [challengeId]);

  useEffect(() => {
    if (challengeId) fetchStats();
  }, [fetchStats, challengeId]);

  const onInscritsSaved = useCallback((n: number | null) => {
    setData((prev: any) => {
      if (!prev) return prev;
      const d = prev.overview.visiteurs_distincts;
      return {
        ...prev,
        overview: {
          ...prev.overview,
          inscrits_externes: n,
          taux_conversion_reel:
            n !== null && d > 0 ? Math.round((n / d) * 1000) / 10 : null,
        },
      };
    });
  }, []);

  const exportPdf = () => {
    setGeneratedAt(new Date().toLocaleString("fr-FR"));
    setTimeout(() => window.print(), 350); // laisse recharts se redimensionner
  };

  if (loading) {
    return (
      <div className="w-full flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="animate-spin text-orange-700" size={40} />
        <p className="text-slate-500 font-medium animate-pulse">
          Chargement des analyses...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full p-8 text-center bg-red-50 rounded-xl border border-red-100">
        <p className="text-red-600 font-medium">
          Impossible de charger les statistiques du challenge.
        </p>
        <button
          onClick={fetchStats}
          className="mt-4 text-sm font-semibold text-red-700 underline underline-offset-4"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const o = data.overview;
  const periode = `du ${fmtDate(data.meta.datelancement)} au ${fmtDate(data.meta.datefin)}`;

  // Sous-onglets : un par rubrique
  const subTabs = isExternal
    ? [
        { id: "overview", label: "Vue d'ensemble" },
        { id: "visibility", label: "Visibilité et provenance" },
        { id: "interest", label: "Intérêt suscité" },
        { id: "visitors", label: "Liste des visiteurs" },
      ]
    : [
        { id: "overview", label: "Vue d'ensemble" },
        { id: "visibility", label: "Visibilité et provenance" },
        { id: "participation", label: "Participation" },
        { id: "origin", label: "Provenance des participants" },
      ];

  // Rubrique inactive : repliée à l'écran, mais dépliée dans le PDF (voir le <style>)
  const panel = (id: string) =>
    `ti-panel ${subTab === id ? "" : "ti-panel-off"}`;

  return (
    <div id="ti-stats-report" className="w-full space-y-10 py-6">
      <style>{`
        .ti-print-only{display:none}
        .ti-panel-off{height:0;overflow:hidden;visibility:hidden}
        @media print{
          @page{size:A4;margin:12mm}
          body *{visibility:hidden !important}
          #ti-stats-report,#ti-stats-report *{visibility:visible !important}
          #ti-stats-report{position:absolute;left:0;top:0;width:100%}
          .ti-no-print{display:none !important}
          .ti-print-only{display:block !important}
          .ti-avoid-break{break-inside:avoid}
          *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
          .ti-panel-off{height:auto !important;overflow:visible !important}
          .ti-panel + .ti-panel{margin-top:2.5rem}
        }
      `}</style>

      {/* En-tête du PDF (visible uniquement à l'impression) */}
      <div
        className="ti-print-only pb-3 border-b-2"
        style={{ borderColor: ORANGE }}
      >
        <p
          className="text-xs font-bold tracking-widest"
          style={{ color: ORANGE }}
        >
          TALENT INNOVANT
        </p>
        <h1 className="text-xl font-bold text-black">
          Statistiques — {titre || data.meta.titre}
        </h1>
        <p className="text-sm text-slate-700">
          {isExternal ? "Challenge externe" : "Challenge interne"} · Période :{" "}
          {periode}
        </p>
        <p className="text-xs text-slate-500">
          Document généré le {generatedAt}
        </p>
      </div>

      {/* Titre + export */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="text-orange-700" size={24} />
          <h2 className="text-[15px] md:text-xl font-bold text-slate-900 tracking-tight">
            Statistiques de performance du challenge
          </h2>
        </div>
        <button
          onClick={exportPdf}
          className="ti-no-print flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-sm font-bold transition-colors"
        >
          <Printer size={16} />{" "}
          <span className="hidden sm:inline">Exporter en PDF</span>
          <span className="sm:hidden">PDF</span>
        </button>
      </div>

      {/* SOUS-ONGLETS (écran uniquement) */}
      <div className="ti-no-print border-b border-slate-200">
        <div
          role="tablist"
          className="flex overflow-x-auto no-scrollbar scrollbar-hide scroll-smooth -mb-px"
        >
          {subTabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={subTab === t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-4 md:px-5 py-3 whitespace-nowrap text-sm font-semibold border-b-2 transition-colors ${
                subTab === t.id
                  ? "border-orange-700 text-orange-700"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        {/* A. VUE D'ENSEMBLE */}
        <div className={panel("overview")} aria-hidden={subTab !== "overview"}>
          <Section
            title="Vue d'ensemble"
            subtitle={
              data.meta.suivi_depuis
                ? `Suivi détaillé depuis le ${fmtDate(data.meta.suivi_depuis)}`
                : "Le suivi détaillé démarre à la première consultation."
            }
          >
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              <StatCard
                icon={Eye}
                label="Vues totales"
                value={nf(o.vues_total)}
                hint={`${nf(o.vues_connectes)} connectés · ${nf(o.vues_deconnectes)} déconnectés`}
                help="Nombre de consultations de la page du challenge (une par navigateur), connecté ou non."
              />
              <StatCard
                icon={Users}
                label="Visiteurs uniques (estimation)"
                value={nf(o.visiteurs_uniques)}
                hint="Compte pour les connectés, identifiant anonyme du navigateur sinon."
                help="Nombre de personnes différentes ayant consulté la page. C'est une estimation."
              />
              {isExternal ? (
                <>
                  <StatCard
                    icon={MousePointerClick}
                    label="Clics de confirmation"
                    value={nf(o.clics_total)}
                    hint="Redirections confirmées vers votre plateforme."
                    help="Nombre de fois où un talent connecté a cliqué sur « Continuer vers le challenge » pour aller sur votre plateforme."
                  />
                  <StatCard
                    icon={UserCheck}
                    label="Visiteurs distincts ayant confirmé"
                    value={nf(o.visiteurs_distincts)}
                    help="Nombre de talents différents ayant cliqué. Un talent qui clique plusieurs fois n'est compté qu'une fois."
                  />
                  <StatCard
                    icon={Target}
                    label="Taux de clics (CTR)"
                    value={pct(o.ctr)}
                    hint="Clics de confirmation / vues totales."
                    help="Part des vues qui ont abouti à un clic vers votre plateforme."
                  />
                </>
              ) : (
                <>
                  <StatCard
                    icon={Users}
                    label="Participants"
                    value={nf(o.participants)}
                    help="Talents ayant soumis au moins un projet : ils deviennent participants dès leur première soumission."
                  />
                  <StatCard
                    icon={Rocket}
                    label="Projets soumis"
                    value={nf(o.projets_soumis)}
                    help="Nombre total de projets déposés. Un participant peut en soumettre plusieurs."
                  />
                  <StatCard
                    icon={Target}
                    label="Taux de participation"
                    value={pct(o.taux_participation)}
                    hint="Participants / vues totales."
                    help="Part des vues de la page qui ont abouti à une participation."
                  />
                </>
              )}
              <StatCard
                icon={Share2}
                label="Partages enregistrés"
                value={nf(o.partages)}
                help="Nombre de partages effectués par des utilisateurs connectés."
              />
            </div>
            <div className="flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
              <Info size={14} className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>
                  Nombre de partages enregistrés (utilisateurs connectés
                  uniquement). Les partages effectués en étant déconnecté ne
                  sont pas comptabilisés.
                </p>
                {isExternal && (
                  <p>
                    Un clic de confirmation indique une demande de redirection :
                    il ne prouve ni le chargement de la plateforme externe ni le
                    dépôt d'une candidature.
                  </p>
                )}
                {!isExternal && o.participants_avant_suivi > 0 && (
                  <p>
                    {nf(o.participants_avant_suivi)} participant(s) se sont
                    inscrits avant le début du suivi des vues : le taux de
                    participation peut être surestimé.
                  </p>
                )}
              </div>
            </div>
          </Section>
        </div>

        {/* B. VISIBILITÉ ET PROVENANCE */}
        <div
          className={panel("visibility")}
          aria-hidden={subTab !== "visibility"}
        >
          <Section title="Visibilité et provenance">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="lg:col-span-2">
                <LineCard
                  title="Évolution quotidienne des vues"
                  data={data.vues_par_jour}
                  label="Vues"
                  help="Nombre de consultations de la page, jour par jour, depuis le début du suivi."
                />
              </div>
              <ProvenanceCard
                title="Provenance du trafic"
                rows={data.provenance_vues}
                unit="vues"
                help="D'où viennent les visiteurs : lien partagé sur WhatsApp, Facebook ou LinkedIn, ou directement sur TALENT INNOVANT (accueil, recherche, notification, lien copié…)."
              />
              <ConnectesCard
                connectes={o.vues_connectes}
                deconnectes={o.vues_deconnectes}
              />
            </div>
          </Section>
        </div>

        {isExternal ? (
          <>
            {/* C. INTÉRÊT SUSCITÉ */}
            <div
              className={panel("interest")}
              aria-hidden={subTab !== "interest"}
            >
              <Section title="Intérêt suscité par le challenge">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <LineCard
                      title="Évolution quotidienne des clics de confirmation"
                      data={data.clics_par_jour}
                      label="Clics"
                      help="Nombre de clics sur « Continuer vers le challenge » chaque jour : montre comment l'intérêt évolue dans le temps."
                    />
                  </div>
                  <InscritsCard
                    challengeId={challengeId}
                    distincts={o.visiteurs_distincts}
                    saved={o.inscrits_externes}
                    onSaved={onInscritsSaved}
                  />
                  <PieCard
                    title="Visiteurs ayant confirmé par région"
                    data={data.visiteurs_par_region}
                    help="Région indiquée dans le profil des talents ayant cliqué. « Région non renseignée » : profil sans région."
                  />
                  <PieCard
                    title="Visiteurs ayant confirmé par domaine"
                    data={data.visiteurs_par_domaine}
                    help="Domaine principal indiqué dans le profil des talents ayant cliqué."
                  />
                  <div className="md:col-span-2">
                    <ProvenanceCard
                      title="Provenance des clics de confirmation"
                      rows={data.provenance_clics}
                      unit="clics"
                      help="Parmi les talents qui ont visité votre plateforme en cliquant sur « Continuer vers le challenge » (depuis TALENT INNOVANT), d'où venaient-ils : WhatsApp, Facebook, LinkedIn ou TALENT INNOVANT ?"
                    />
                  </div>
                </div>
              </Section>
            </div>

            {/* D. LISTE DES VISITEURS */}
            <div
              className={panel("visitors")}
              aria-hidden={subTab !== "visitors"}
            >
              <Section
                title="Liste des visiteurs"
                subtitle="Talents ayant confirmé leur redirection (chacun n'apparaît qu'une fois)."
              >
                <VisiteursList
                  challengeId={challengeId}
                  total={o.visiteurs_distincts}
                  titre={titre}
                />
              </Section>
            </div>
          </>
        ) : (
          <>
            {/* C. PARTICIPATION */}
            <div
              className={panel("participation")}
              aria-hidden={subTab !== "participation"}
            >
              <Section title="Participation">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="lg:col-span-2">
                    <LineCard
                      title="Évolution quotidienne des participations"
                      data={data.participations_par_jour}
                      label="Participations"
                      help="Nombre de talents devenus participants chaque jour (en soumettant leur projet)."
                    />
                  </div>
                  <PieCard
                    title="Participants par domaine"
                    data={data.participants_par_domaine}
                    help="Domaine principal indiqué dans le profil des participants."
                  />
                  <PieCard
                    title="Participants par région"
                    data={data.participants_par_region}
                    help="Région indiquée dans le profil des participants. « Région non renseignée » : profil sans région."
                  />
                  {data.informes && (
                    <Card
                      title="Talents informés du challenge"
                      help="Talents ciblés (domaine, région, e-mails acceptés) auxquels l'annonce du challenge a été envoyée par e-mail."
                    >
                      <p className="text-sm text-slate-700">
                        Par email : <b>{nf(data.informes.email)}</b> talent(s)
                        traité(s) sur {nf(data.informes.cible)} ciblé(s)
                        {data.informes.termine ? "" : " (envoi en cours)"}.
                      </p>
                    </Card>
                  )}
                </div>
              </Section>
            </div>

            {/* D. PROVENANCE DES PARTICIPANTS */}
            <div className={panel("origin")} aria-hidden={subTab !== "origin"}>
              <Section
                title="Provenance des participants"
                subtitle="La provenance individuelle est visible dans l'onglet Participants."
              >
                <ProvenanceCard
                  title="Participants par provenance"
                  rows={data.provenance_participants}
                  unit="participants"
                  help="Source par laquelle chaque participant est arrivé sur le challenge avant de soumettre son projet : WhatsApp, Facebook, LinkedIn ou TALENT INNOVANT."
                />
              </Section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
