"use client";

// Emplacement : app/components/pwa/PushHelpModal.tsx
// Guide animé affiché quand le navigateur n'a pas répondu à la demande d'autorisation.
// Dès que l'autorisation est accordée, il se ferme et termine l'activation tout seul.
//
// Trois versions, choisies automatiquement selon l'appareil :
//   - "desktop" : ordinateur. Barre d'adresse avec la cloche (à gauche OU à droite selon le navigateur)
//   - "mobile"  : téléphone / tablette Android (et iPhone/iPad avec l'application installée).
//                 La demande est une fenêtre native « Autoriser / Bloquer »
//   - "ios"     : iPhone / iPad dont le site n'est pas installé : il faut d'abord
//                 l'ajouter à l'écran d'accueil, sinon les notifications sont impossibles

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Lock, PlusSquare, Share, X } from "lucide-react";
import toast from "react-hot-toast";
import { usePwa } from "./PwaProvider";
import { getLastPushError } from "@/app/lib/push";

/** Événement à émettre (window.dispatchEvent) pour ouvrir ce guide depuis n'importe où */
export const PUSH_HELP_EVENT = "ti-push-help";

type Side = "left" | "right";
type Variant = "desktop" | "mobile" | "ios";

/** Détecte le type d'appareil (appelé uniquement côté navigateur, à l'ouverture) */
function detectVariant(): Variant {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;

  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    // iPad récent : il se présente comme un Mac mais possède un écran tactile
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIos) {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    return standalone ? "mobile" : "ios";
  }

  // Android : téléphones ET tablettes (la demande y est une fenêtre native)
  if (/android/i.test(ua)) return "mobile";

  return "desktop";
}

/** Flèche SVG classique (trait + pointe en chevron), orientée vers le HAUT */
function ArrowUp({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={(size * 22) / 34}
      height={size}
      viewBox="0 0 22 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 32V4" />
      <path d="M3 12L11 4L19 12" />
    </svg>
  );
}

/** Pastille cloche qui pulse */
function PulsingBell() {
  return (
    <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
      <motion.span
        className="absolute inset-0 rounded-full bg-orange-400/40"
        animate={{ scale: [1, 1.9], opacity: [0.7, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
      />
      <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 text-orange-700">
        <Bell size={16} />
      </span>
    </div>
  );
}

/** Illustration ordinateur : barre d'adresse, cloche (gauche ou droite), flèche animée */
function DesktopIllustration({ side }: { side: Side }) {
  const bellOnRight = side === "right";
  return (
    <div className="mt-6">
      <div
        className={`flex w-full items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 ${
          bellOnRight ? "flex-row-reverse" : ""
        }`}
      >
        <PulsingBell />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Lock size={13} className="shrink-0 text-gray-400" />
          <span className="truncate text-xs text-gray-500">
            talentinnovant.com
          </span>
        </div>
      </div>

      <div
        className={`mt-1 flex ${
          bellOnRight ? "justify-end pr-[11px]" : "justify-start pl-[11px]"
        }`}
      >
        <motion.div
          className="text-orange-700"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowUp />
        </motion.div>
      </div>
    </div>
  );
}

/** Illustration téléphone / tablette : la fenêtre « Autoriser » en surbrillance */
function MobileIllustration() {
  return (
    <div className="mt-6 flex justify-center">
      <div className="relative w-48 rounded-[2rem] border-[5px] border-gray-800 bg-gray-100 px-2 pb-4 pt-3 shadow-lg">
        {/* encoche */}
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-gray-800" />

        {/* fausse page en arrière-plan */}
        <div className="space-y-1.5 px-1 opacity-60">
          <div className="h-2 w-2/3 rounded bg-gray-300" />
          <div className="h-2 w-full rounded bg-gray-300" />
          <div className="h-2 w-5/6 rounded bg-gray-300" />
        </div>

        {/* fenêtre d'autorisation */}
        <div className="relative mt-3 rounded-2xl bg-white p-3 shadow-md">
          <div className="flex items-start gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700">
              <Bell size={14} />
            </span>
            <p className="text-left text-[10px] font-semibold leading-snug text-gray-800">
              talentinnovant.com souhaite vous envoyer des notifications
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <span className="rounded-lg bg-gray-100 py-1.5 text-center text-[10px] font-bold text-gray-500">
              Bloquer
            </span>
            <span className="relative">
              <motion.span
                className="absolute inset-0 rounded-lg bg-orange-400/50"
                animate={{ scale: [1, 1.35], opacity: [0.8, 0] }}
                transition={{
                  duration: 1.3,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
              />
              <span className="relative block rounded-lg bg-orange-700 py-1.5 text-center text-[10px] font-bold text-white">
                Autoriser
              </span>
            </span>
          </div>

          {/* flèche vers « Autoriser » */}
          <div className="mt-1 flex justify-end pr-5">
            <motion.div
              className="text-orange-700"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
            >
              <ArrowUp size={26} />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Illustration iPhone / iPad : Partager → Sur l'écran d'accueil */
function IosIllustration() {
  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <div className="relative">
        <motion.span
          className="absolute inset-0 rounded-2xl bg-orange-400/40"
          animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
        />
        <div className="relative flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Share size={26} />
          <span className="mt-0.5 text-[9px] font-bold">Partager</span>
        </div>
      </div>

      <motion.span
        className="text-xl font-bold text-orange-700"
        animate={{ x: [0, 4, 0] }}
        transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
        aria-hidden="true"
      >
        →
      </motion.span>

      <div className="flex h-16 w-24 flex-col items-center justify-center rounded-2xl bg-gray-100 px-1 text-gray-700">
        <PlusSquare size={24} />
        <span className="mt-0.5 text-center text-[9px] font-bold leading-tight">
          Sur l'écran d'accueil
        </span>
      </div>
    </div>
  );
}

const COPY: Record<
  Variant,
  { title: string; text: string; steps: string[]; note: string }
> = {
  desktop: {
    title: "Une dernière étape dans votre navigateur",
    text: "Votre navigateur affiche la demande de façon discrète. Il suffit d'autoriser les notifications depuis la barre d'adresse.",
    steps: [
      "Cliquez sur la cloche dans la barre d'adresse, en haut à gauche ou à droite",
      "Choisissez « Autoriser »",
      "C'est tout : l'activation se termine automatiquement",
    ],
    note: "Vous ne voyez pas la cloche ? Cliquez sur le cadenas à gauche de l'adresse, puis sur « Notifications » → « Autoriser ».",
  },
  mobile: {
    title: "Touchez « Autoriser »",
    text: "Une fenêtre de votre téléphone vous demande l'autorisation d'envoyer des notifications. Il suffit de toucher Autoriser.",
    steps: [
      "Repérez la fenêtre qui s'affiche sur votre écran",
      "Touchez « Autoriser »",
      "C'est tout : l'activation se termine automatiquement",
    ],
    note: "Rien ne s'affiche ? Touchez le cadenas à côté de l'adresse (ou les 3 points ⋮, puis « Paramètres du site »), puis « Notifications » → « Autoriser ».",
  },
  ios: {
    title: "Ajoutez d'abord l'application",
    text: "Sur iPhone et iPad, les notifications fonctionnent une fois Talent Innovant ajouté à votre écran d'accueil.",
    steps: [
      "Touchez le bouton « Partager » de Safari (carré avec une flèche vers le haut)",
      "Touchez « Sur l'écran d'accueil », puis « Ajouter »",
      "Ouvrez Talent Innovant depuis votre écran d'accueil et activez les notifications",
    ],
    note: "Le bouton « Partager » se trouve en bas de l'écran (iPhone) ou en haut à droite (iPad).",
  },
};

export default function PushHelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { activatePush } = usePwa();
  const [mounted, setMounted] = useState(false);
  const [variant, setVariant] = useState<Variant>("desktop");
  const [side, setSide] = useState<Side>("left");
  const handled = useRef(false);

  useEffect(() => setMounted(true), []);

  // À chaque ouverture : réarme la détection, choisit la version selon l'appareil.
  // Edge (ordinateur) place la cloche à droite.
  useEffect(() => {
    if (!open) return;
    handled.current = false;
    setVariant(detectVariant());
    const isEdge =
      typeof navigator !== "undefined" && /Edg\//.test(navigator.userAgent);
    setSide(isEdge ? "right" : "left");
  }, [open]);

  // Ordinateur : l'illustration alterne entre les deux positions possibles de la cloche
  useEffect(() => {
    if (!open || variant !== "desktop") return;
    const id = setInterval(
      () => setSide((s) => (s === "left" ? "right" : "left")),
      2500,
    );
    return () => clearInterval(id);
  }, [open, variant]);

  // Autorisation obtenue : on ferme et on termine l'activation (abonnement + serveur)
  const finish = useCallback(async () => {
    if (handled.current) return;
    handled.current = true;
    onClose();
    const result = await activatePush(); // déjà autorisé : aucune fenêtre ne s'affiche
    if (result === "granted") {
      toast.success("Notifications activées !");
    } else if (result === "error") {
      toast.error(
        `Activation impossible : ${getLastPushError() || "raison inconnue"}`,
        { duration: 8000 },
      );
    }
  }, [activatePush, onClose]);

  // Surveille l'autorisation pendant que le guide est ouvert
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let status: PermissionStatus | null = null;

    const check = () => {
      if (typeof Notification === "undefined") return;
      if (Notification.permission === "granted") finish();
      else if (Notification.permission === "denied") onClose();
    };

    try {
      navigator.permissions
        ?.query({ name: "notifications" as PermissionName })
        .then((s) => {
          if (cancelled) return;
          status = s;
          s.onchange = check;
        })
        .catch(() => {});
    } catch {}

    const poll = setInterval(check, 1000); // filet de sécurité si l'événement n'est pas émis

    return () => {
      cancelled = true;
      clearInterval(poll);
      if (status) status.onchange = null;
    };
  }, [open, finish, onClose]);

  // Échap = fermer
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const recheck = () => {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      finish();
    } else {
      toast(
        variant === "desktop"
          ? "Pas encore autorisé : cliquez sur la cloche, puis sur « Autoriser »."
          : "Pas encore autorisé : touchez « Autoriser » dans la fenêtre qui s'affiche.",
        { duration: 5000 },
      );
    }
  };

  if (!mounted) return null;

  const copy = COPY[variant];

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="push-help-title"
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white px-5 pb-6 pt-8 shadow-2xl [max-height:92dvh] sm:max-w-md sm:px-6"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="absolute right-3 top-3 rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={20} />
            </button>

            <h2
              id="push-help-title"
              className="px-6 text-center text-lg font-extrabold leading-tight text-gray-900 sm:text-xl"
            >
              {copy.title}
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-gray-600">
              {copy.text}
            </p>

            {variant === "desktop" && <DesktopIllustration side={side} />}
            {variant === "mobile" && <MobileIllustration />}
            {variant === "ios" && <IosIllustration />}

            <ol className="mt-5 space-y-3 text-sm text-gray-700">
              {copy.steps.map((text, i) => (
                <motion.li
                  key={`${variant}-${i}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.15 }}
                  className="flex items-start gap-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{text}</span>
                </motion.li>
              ))}
            </ol>

            <p className="mt-4 text-xs leading-relaxed text-gray-600">
              {copy.note}
            </p>

            <div className="mt-5 flex gap-3">
              {variant === "ios" ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-2xl bg-orange-700 py-3 text-sm font-bold text-white shadow-lg shadow-orange-700/25 transition hover:bg-orange-800 active:scale-[0.98]"
                >
                  J'ai compris
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-2xl border border-gray-200 py-3 text-sm font-bold text-gray-600 transition hover:bg-gray-50"
                  >
                    Plus tard
                  </button>
                  <button
                    type="button"
                    onClick={recheck}
                    className="flex-[1.4] rounded-2xl bg-orange-700 py-3 text-sm font-bold text-white shadow-lg shadow-orange-700/25 transition hover:bg-orange-800 active:scale-[0.98]"
                  >
                    J'ai autorisé
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
