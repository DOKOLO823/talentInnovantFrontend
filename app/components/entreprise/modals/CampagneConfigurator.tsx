"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Gift,
  Loader2,
  Mail,
  MessageSquareText,
  Megaphone,
  MessageCircle,
  Rocket,
  Wallet,
  X,
} from "lucide-react";
import { apiFetch } from "@/app/lib/api";

type TypeChallenge = "interne" | "externe";
type Canal = { actif: boolean; regions: string[]; sans_region?: boolean };
type RegionInfo = { nom: string; email: number; sms: number };
type Ligne = {
  cle: string;
  libelle: string;
  detail?: string | null;
  montant: number;
};
type Devis = {
  lignes: Ligne[];
  total: number;
  destinataires: { email: number; sms: number };
  sans_region: { email: number; sms: number };
  offert: boolean;
};

const STORAGE_KEY = "ti_campagne";
const DRAFT_PREFIX = "ti_form_draft:";

const fcfa = (n: number) => n.toLocaleString("fr-FR") + " FCFA";
const nb = (n: number) => n.toLocaleString("fr-FR");

// Un canal coché sans région n'est pas activé (même règle que le backend)
const effectif = (c: Canal): Canal =>
  c.actif && c.regions.length > 0 ? c : { actif: false, regions: [] };

function buildForm(
  type: TypeChallenge,
  email: Canal,
  sms: Canal,
  promo: boolean,
  sponsor: boolean,
  smsLot: boolean,
) {
  const e = effectif(email);
  const s =
    sms.actif && (sms.regions.length > 0 || smsLot)
      ? sms
      : { actif: false, regions: [] };

  const fd = new FormData();
  fd.append("type", type);
  fd.append("email[actif]", e.actif ? "1" : "0");
  e.regions.forEach((r, i) => fd.append(`email[regions][${i}]`, r));
  fd.append("sms[actif]", s.actif ? "1" : "0");
  fd.append("sms[sans_region]", s.actif && smsLot ? "1" : "0");
  s.regions.forEach((r, i) => fd.append(`sms[regions][${i}]`, r));
  fd.append("promo", promo ? "1" : "0");
  fd.append("sponsor", sponsor ? "1" : "0");
  return fd;
}

function Section({ icon, title, desc, actif, onToggle, children }: any) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={actif}
          onChange={(e) => onToggle(e.target.checked)}
          className="mt-1 w-5 h-5 accent-orange-700 shrink-0 cursor-pointer"
        />
        <div>
          <p className="text-sm font-black text-slate-900 flex items-center gap-2">
            {icon} {title}
          </p>
          <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
            {desc}
          </p>
        </div>
      </label>
      {children}
    </section>
  );
}

function RegionGrid({
  regions,
  canal,
  selected,
  onToggle,
}: {
  regions: RegionInfo[];
  canal: "email" | "sms";
  selected: string[];
  onToggle: (nom: string) => void;
}) {
  return (
    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
      {regions.map((r) => {
        const sel = selected.includes(r.nom);
        return (
          <button
            key={r.nom}
            type="button"
            onClick={() => onToggle(r.nom)}
            className={`text-left px-3 py-2 rounded-lg border transition-all ${
              sel
                ? "bg-orange-700 border-orange-700 text-white"
                : "bg-white border-slate-200 text-slate-700 hover:border-orange-400 hover:bg-orange-50"
            }`}
          >
            <span className="block text-xs font-bold truncate">{r.nom}</span>
            <span
              className={`block text-[11px] ${sel ? "text-orange-100" : "text-slate-700"}`}
            >
              {nb(r[canal])} talent{r[canal] > 1 ? "s" : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// Toujours affiché, avec le nombre réel, que le canal soit coché ou non
function LotSansRegion({
  nombre,
  actif,
  offert,
}: {
  nombre: number;
  actif: boolean;
  offert: boolean;
}) {
  return (
    <div
      className={`mt-3 flex items-start gap-3 rounded-lg border px-3 py-2.5 text-xs ${
        actif
          ? "border-orange-300 bg-orange-50"
          : "border-dashed border-slate-300 bg-slate-50"
      }`}
    >
      <Gift
        size={16}
        className={`mt-0.5 shrink-0 ${actif ? "text-orange-700" : "text-slate-700"}`}
      />
      <div>
        <p className="font-bold text-slate-900">
          Lot « région non renseignée » · {nb(nombre)} talent
          {nombre > 1 ? "s" : ""}
        </p>
        <p className="text-slate-700 mt-0.5 leading-relaxed">
          Ces talents n'ont pas indiqué leur région.{" "}
          {offert
            ? actif
              ? "Ils sont inclus automatiquement dans votre diffusion, sans supplément : c'est offert."
              : "Dès que vous sélectionnez au moins une région, ils sont inclus gratuitement."
            : actif
              ? "Ils sont inclus automatiquement dans votre diffusion et facturés au même tarif."
              : "Dès que vous sélectionnez au moins une région, ils sont inclus automatiquement."}
        </p>
      </div>
    </div>
  );
}

function LotSmsOptionnel({
  nombre,
  coche,
  onToggle,
}: {
  nombre: number;
  coche: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <label
      className={`mt-3 flex items-start gap-3 rounded-lg border px-3 py-2.5 text-xs cursor-pointer ${
        coche
          ? "border-orange-300 bg-orange-50"
          : "border-dashed border-slate-300 bg-slate-50"
      }`}
    >
      <input
        type="checkbox"
        checked={coche}
        disabled={false}
        onChange={(e) => onToggle(e.target.checked)}
        className="mt-0.5 w-4 h-4 accent-orange-700 shrink-0"
      />
      <div>
        <p className="font-bold text-slate-900">
          Inclure le lot « région non renseignée » · {nb(nombre)} talent
          {nombre > 1 ? "s" : ""}
        </p>
        <p className="text-slate-600 mt-0.5 leading-relaxed">
          Ces talents n'ont pas indiqué leur région. Pour les SMS, ce lot est
          payant, au même tarif que les autres destinataires.
        </p>
      </div>
    </label>
  );
}

function RechargeModal({
  open,
  onClose,
  manque,
  whatsapp,
}: {
  open: boolean;
  onClose: () => void;
  manque: number;
  whatsapp: string | null;
}) {
  if (!open) return null;
  const url = whatsapp
    ? `https://wa.me/${whatsapp}?text=` +
      encodeURIComponent(
        "Bonjour, je souhaite recharger mon solde Talent Innovant pour lancer ma campagne de diffusion.",
      )
    : null;
  return (
    <div
      className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center border border-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-slate-100 hover:bg-red-50 hover:text-red-500 rounded-full transition"
        >
          <X size={18} />
        </button>
        <div className="w-16 h-16 bg-orange-50 border border-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
          <Wallet className="text-orange-700" size={28} />
        </div>
        <h3 className="text-lg font-black text-slate-900 mb-2">
          Solde insuffisant
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Il vous manque{" "}
          <span className="font-bold text-slate-900">{fcfa(manque)}</span> pour
          lancer cette campagne. Rechargez votre compte, ou allégez votre
          configuration.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 bg-[#25D366] hover:brightness-95 text-white font-bold rounded-xl text-sm shadow-lg shadow-green-200 transition"
            >
              <MessageCircle size={18} fill="currentColor" /> Recharger via
              WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 text-sm font-bold text-slate-500 hover:text-slate-800 transition"
          >
            Modifier ma campagne
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CampagneConfigurator({
  type,
  onBack,
  onClose,
}: {
  type: TypeChallenge;
  onBack: () => void;
  onClose: () => void;
}) {
  const router = useRouter();

  const [regions, setRegions] = useState<RegionInfo[]>([]);
  const [sansRegion, setSansRegion] = useState({ email: 0, sms: 0 });
  const [offert, setOffert] = useState(true);
  const [solde, setSolde] = useState(0);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const [sponsorDispo, setSponsorDispo] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [errorOptions, setErrorOptions] = useState(false);

  // Rien n'est activé par défaut
  const [email, setEmail] = useState<Canal>({ actif: false, regions: [] });
  const [sms, setSms] = useState<Canal>({ actif: false, regions: [] });
  const [smsPerso, setSmsPerso] = useState(false);
  const [promo, setPromo] = useState(false);
  const [sponsor, setSponsor] = useState(false);

  const [devis, setDevis] = useState<Devis | null>(null);
  const [loadingDevis, setLoadingDevis] = useState(false);
  const [showRecharge, setShowRecharge] = useState(false);
  const seq = useRef(0);

  const [smsLot, setSmsLot] = useState(false);

  // Options : compteurs par région, lot sans région, solde (indépendant de toute sélection)
  useEffect(() => {
    apiFetch("/challenges/campagne/options", { method: "GET" })
      .then((res) => {
        if (res?.statut === 200) {
          setRegions(res.regions ?? []);
          setSansRegion(res.sans_region ?? { email: 0, sms: 0 });
          setOffert(res.offert !== false);
          setSolde(Number(res.solde) || 0);
          setWhatsapp(res.whatsapp_recharge || null);
          setSponsorDispo(!!res.sponsor_disponible);
        } else setErrorOptions(true);
      })
      .catch(() => setErrorOptions(true))
      .finally(() => setLoadingOptions(false));
  }, []);

  // Devis calculé par le serveur (anti-rebond, réponses périmées ignorées)
  useEffect(() => {
    const id = ++seq.current;
    setLoadingDevis(true);
    const t = setTimeout(() => {
      apiFetch("/challenges/campagne/devis", {
        method: "POST",
        body: buildForm(
          type,
          email,
          sms,
          promo,
          sponsor && sponsorDispo,
          smsLot,
        ),
      })
        .then((res) => {
          if (id !== seq.current) return;
          if (res?.statut === 200) {
            setDevis(res.devis);
            if (typeof res.solde === "number") setSolde(res.solde);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (id === seq.current) setLoadingDevis(false);
        });
    }, 250);
    return () => clearTimeout(t);
  }, [type, email, sms, promo, sponsor, sponsorDispo, smsLot]);

  const ordonner = (liste: string[]) =>
    regions.map((r) => r.nom).filter((n) => liste.includes(n));

  // ── E-mail ──
  const toggleEmail = (on: boolean) => {
    setEmail({ actif: on, regions: [] });
    if (!on && sms.actif && !smsPerso) setSms({ actif: true, regions: [] });
  };

  const toggleRegionEmail = (nom: string) => {
    const next = email.regions.includes(nom)
      ? email.regions.filter((r) => r !== nom)
      : [...email.regions, nom];
    const ordered = ordonner(next);
    setEmail({ actif: true, regions: ordered });
    // Tant que la sélection SMS n'a pas été personnalisée, elle suit celle des e-mails
    if (sms.actif && !smsPerso) setSms({ actif: true, regions: ordered });
  };

  // ── SMS ──
  const toggleSms = (on: boolean) => {
    setSmsLot(false);
    if (on) {
      setSms({ actif: true, regions: [...email.regions] }); // présélection = régions e-mail
    } else {
      setSms({ actif: false, regions: [] });
    }
    setSmsPerso(false);
  };

  const toggleRegionSms = (nom: string) => {
    const next = sms.regions.includes(nom)
      ? sms.regions.filter((r) => r !== nom)
      : [...sms.regions, nom];
    setSms({ actif: true, regions: ordonner(next) });
    setSmsPerso(true); // dès lors, les e-mails n'écrasent plus les SMS
  };

  const total = devis?.total ?? 0;
  const suffisant = !!devis && solde >= total;
  const manque = Math.max(0, total - solde);
  const pret = !!devis && !loadingDevis;

  const handleContinue = () => {
    if (!pret) return;
    if (!suffisant) {
      setShowRecharge(true);
      return;
    }
    const token =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    try {
      // Nouvelle campagne = nouveau parcours : on oublie les anciens brouillons de formulaire
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith(DRAFT_PREFIX))
        .forEach((k) => sessionStorage.removeItem(k));

      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          type,
          email: effectif(email),
          sms: {
            actif: sms.actif && (sms.regions.length > 0 || smsLot),
            regions: sms.regions,
            sans_region: sms.actif && smsLot,
          },
          promo,
          sponsor: sponsor && sponsorDispo,
          token,
        }),
      );
    } catch {
      return;
    }
    router.push(`/challenge/create?lieu=${type}&typechallenge=entreprise`);
    onClose();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 md:p-8">
        {loadingOptions ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="animate-spin text-orange-700" size={40} />
            <p className="text-sm text-slate-500">Chargement des données…</p>
          </div>
        ) : errorOptions ? (
          <p className="text-center text-sm text-red-500 py-24">
            Impossible de charger la configuration. Réessayez dans un instant.
          </p>
        ) : (
          <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
            <div className="space-y-5">
              <Section
                icon={<Mail size={16} className="text-orange-700" />}
                title="Diffusion par e-mail"
                desc="Les talents des régions choisies, dans les domaines de votre challenge, reçoivent une annonce par e-mail."
                actif={email.actif}
                onToggle={toggleEmail}
              >
                {email.actif && (
                  <RegionGrid
                    regions={regions}
                    canal="email"
                    selected={email.regions}
                    onToggle={toggleRegionEmail}
                  />
                )}

                {email.actif && (
                  <LotSansRegion
                    nombre={sansRegion.email}
                    actif={email.actif && email.regions.length > 0}
                    offert={offert}
                  />
                )}

                {email.actif && email.regions.length === 0 && (
                  <p className="mt-2 text-xs text-orange-700 font-medium">
                    Sélectionnez au moins une région, sinon cette diffusion ne
                    sera pas activée.
                  </p>
                )}
                {email.actif && email.regions.length > 0 && (
                  <p className="mt-3 text-xs text-slate-600">
                    Nombre de talents qui seront informés par e-mail :{" "}
                    <span className="font-bold text-slate-900">
                      {devis?.destinataires.email
                        ? devis?.destinataires.email
                        : "..."}
                    </span>
                    {sansRegion.email > 0 && (
                      <span className="text-slate-500">
                        {" "}
                        (dont {nb(sansRegion.email)} sans région
                        {offert ? ", offerts" : ""})
                      </span>
                    )}
                  </p>
                )}
              </Section>

              <Section
                icon={
                  <MessageSquareText size={16} className="text-orange-700" />
                }
                title="Diffusion par SMS"
                desc="Uniquement les talents ayant un numéro de téléphone valide. Choisissez les régions indépendamment des e-mails. Les SMS sont toujours payants."
                actif={sms.actif}
                onToggle={toggleSms}
              >
                {sms.actif && (
                  <RegionGrid
                    regions={regions}
                    canal="sms"
                    selected={sms.regions}
                    onToggle={toggleRegionSms}
                  />
                )}

                {sms.actif && (
                  <LotSmsOptionnel
                    nombre={sansRegion.sms}
                    coche={smsLot}
                    onToggle={setSmsLot}
                  />
                )}

                {sms.actif && sms.regions.length === 0 && !smsLot && (
                  <p className="mt-2 text-xs text-orange-700 font-medium">
                    Cochez l'option ci-dessus pour inclure le lot des talents
                    n'ayant pas renseigné leur région.
                  </p>
                )}

                {sms.actif && (sms.regions.length > 0 || smsLot) && (
                  <p className="mt-3 text-xs text-slate-600">
                    Nombre de talents qui seront informés par SMS :{" "}
                    <span className="font-bold text-slate-900">
                      {devis?.destinataires.sms
                        ? devis?.destinataires.sms
                        : "..."}
                    </span>
                    {smsLot && sansRegion.sms > 0 && (
                      <span className="text-slate-500">
                        {" "}
                        (dont {nb(sansRegion.sms)} sans région)
                      </span>
                    )}
                  </p>
                )}
              </Section>

              <Section
                icon={<Megaphone size={16} className="text-orange-700" />}
                title="Promotion sur les réseaux sociaux de TALENT INNOVANT"
                desc="Nous préparons et publions votre challenge sur WhatsApp, Facebook et LinkedIn. Il s'agit d'une prestation de publication : aucun nombre de vues ou de participations n'est garanti."
                actif={promo}
                onToggle={setPromo}
              />

              {sponsorDispo && (
                <Section
                  icon={<Rocket size={16} className="text-orange-700" />}
                  title="Challenge sponsorisé : toujours en tête de liste"
                  desc="Votre challenge s'affiche en premier, pour tous les talents, dans les listes « en cours » et « à venir », avec la mention « Challenge sponsorisé ». Si plusieurs challenges sont sponsorisés, le plus récent passe en premier. L'avantage prend fin avec votre challenge."
                  actif={sponsor}
                  onToggle={setSponsor}
                />
              )}
            </div>

            <aside className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 lg:sticky lg:top-0">
              <h3 className="text-sm font-black text-slate-900">
                Récapitulatif
              </h3>

              <ul className="space-y-3">
                {(devis?.lignes ?? []).map((l) => (
                  <li
                    key={l.cle}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800">{l.libelle}</p>
                      {l.detail && (
                        <p className="text-[11px] text-slate-600">{l.detail}</p>
                      )}
                    </div>
                    <span className="font-bold text-slate-900 whitespace-nowrap">
                      {fcfa(l.montant)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-900">Total</span>
                <span className="text-xl font-black text-orange-700">
                  {loadingDevis && !devis ? "…" : fcfa(total)}
                </span>
              </div>

              <div
                className={`rounded-xl border p-3 text-sm ${
                  !devis || suffisant
                    ? "bg-slate-50 border-slate-200 text-slate-700"
                    : "bg-red-50 border-red-100 text-red-700"
                }`}
              >
                <div className="flex justify-between">
                  <span>Solde disponible</span>
                  <b>{fcfa(solde)}</b>
                </div>
                {devis && !suffisant && (
                  <div className="flex justify-between mt-1">
                    <span>Montant à recharger</span>
                    <b>{fcfa(manque)}</b>
                  </div>
                )}
                {devis && suffisant && (
                  <p className="text-[11px] text-slate-600 mt-1">
                    Votre solde couvre cette campagne.
                  </p>
                )}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Le prix est calculé sur l'ensemble des talents des régions
                choisies. L'envoi est ensuite ciblé selon les domaines de votre
                challenge que vous sélectionnerez dans le formulaire.
              </p>
            </aside>
          </div>
        )}
      </div>

      <div className="px-4 md:px-8 py-4 border-t bg-white flex items-center justify-between gap-3 flex-shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="text-xs md:text-sm font-bold text-slate-600 hover:text-slate-800 transition flex items-center gap-2"
        >
          <ArrowLeft size={16} /> Retour
        </button>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-sm font-bold text-slate-900">
            {devis ? fcfa(total) : ""}
          </span>
          <button
            type="button"
            onClick={handleContinue}
            aria-disabled={!pret || !suffisant}
            className={`flex items-center gap-2 px-5 md:px-8 py-3 rounded-xl text-xs md:text-sm font-black text-white transition-all ${
              pret && suffisant
                ? "bg-orange-700 hover:bg-orange-800 shadow-lg active:scale-95"
                : "bg-slate-300 cursor-not-allowed"
            }`}
          >
            Continuer <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <RechargeModal
        open={showRecharge}
        onClose={() => setShowRecharge(false)}
        manque={manque}
        whatsapp={whatsapp}
      />
    </div>
  );
}
