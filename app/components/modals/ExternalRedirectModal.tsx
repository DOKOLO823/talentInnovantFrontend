"use client";

import { useRef, useState } from "react";
import { ArrowRight, ExternalLink, Loader2, X } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import { getProvenanceParam } from "@/lib/provenance";

/**
 * Logique unique de « Continuer vers le challenge » (page de détails ET carte).
 * Exécutée UNIQUEMENT par le 2e bouton du modal : enregistre le clic dans `challengevisiteurs`
 * (jamais plus de 4 s d'attente), puis ouvre le site de l'organisateur.
 */
export function useExternalRedirect(
  challengeId: string | number | undefined,
  site?: string | null,
) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const lock = useRef(false); // anti-double clic

  const confirm = async (onDone?: () => void) => {
    if (lock.current || !challengeId) return;
    lock.current = true;
    setIsRedirecting(true);

    let url = site || "";
    if (url && !url.startsWith("http://") && !url.startsWith("https://")) {
      url = "https://" + url;
    }

    // Onglet ouvert tout de suite (geste utilisateur) pour ne pas être bloqué par le navigateur
    const win = url ? window.open("", "_blank") : null;
    if (win) {
      try {
        win.opener = null;
      } catch {}
    }

    try {
      await Promise.race([
        apiFetch(`/challenge/clic-externe/${challengeId}`, {
          method: "POST",
          body: JSON.stringify({ p: getProvenanceParam(challengeId) }),
        }),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
    } catch (e) {
      console.error("Enregistrement du clic impossible", e);
    }

    if (url) {
      if (win) win.location.href = url;
      else window.open(url, "_blank", "noopener,noreferrer");
    }

    onDone?.();
    setIsRedirecting(false);
    lock.current = false;
  };

  return { isRedirecting, confirm };
}

export default function ExternalRedirectModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
  url?: string | null; // conservé pour compatibilité des appels existants
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 bg-black/70 backdrop-blur-md">
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in duration-300">
        <button
          onClick={onClose}
          disabled={isLoading}
          aria-label="Fermer"
          className="absolute top-3 right-3 p-2 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition disabled:opacity-40"
        >
          <X size={22} />
        </button>
        <div className="p-4 pt-8 text-center">
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ExternalLink className="w-10 h-10 text-orange-700" />
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-3">
            Challenge Externe
          </h3>
          <p className="text-gray-600 text-sm leading-relaxed mb-8">
            Ce challenge se déroule en dehors de{" "}
            <strong>TALENT INNOVANT</strong>. Vous allez être redirigé vers la
            plateforme du challenge pour soumettre votre candidature.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className="flex items-center justify-center gap-2 w-full py-4 bg-orange-700 hover:bg-orange-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-200 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Redirection...
                </>
              ) : (
                <>
                  Continuer vers le challenge
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
            <button
              onClick={onClose}
              disabled={isLoading}
              className="py-3 text-gray-600 font-bold hover:text-gray-600 transition disabled:opacity-40"
            >
              Rester ici
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
