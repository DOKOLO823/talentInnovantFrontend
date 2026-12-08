"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone, ShieldOff, Loader2, X } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import type { DroitContact } from "@/app/lib/useDroitContact";

type Raison = "non_certifie" | "aucun_challenge" | "non_entreprise" | null;

// Bandeau d'explication en haut des pages talents
export function BandeauDroit({ droit }: { droit: DroitContact | null }) {
  const router = useRouter();
  if (!droit || droit.autorise) return null;

  return (
    <div className="mt-4 flex items-start gap-3 px-4 py-3 bg-orange-50 border border-orange-100 rounded-xl text-sm text-orange-800">
      <ShieldOff className="w-4 h-4 shrink-0 mt-0.5 text-orange-600" />
      <span>
        {droit.raison === "non_certifie" ? (
          <>
            Seules les entreprises <strong>certifiées</strong> peuvent contacter
            les talents.{" "}
            {droit.certification_demandee ? (
              "Votre demande de certification est en cours d'examen."
            ) : (
              <button
                onClick={() => router.push("/home-entreprise")}
                className="underline font-semibold hover:text-orange-900"
              >
                Demander la certification
              </button>
            )}
          </>
        ) : (
          <>
            Pour contacter un talent et voir ses coordonnées, vous devez avoir{" "}
            <strong>organisé ou publié au moins un challenge</strong> sur TALENT
            INNOVANT.{" "}
            <button
              onClick={() => router.push("/home-entreprise")}
              className="underline font-semibold hover:text-orange-900"
            >
              Organiser un challenge
            </button>
          </>
        )}{" "}
        Vous pouvez consulter tous les profils librement.
      </span>
    </div>
  );
}

function Blocage({
  raison,
  demandee,
  onClose,
}: {
  raison: Raison;
  demandee: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const certif = raison !== "aucun_challenge";

  return (
    <div className="px-8 py-8 text-center">
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center">
        <ShieldOff className="text-orange-700" size={26} />
      </div>
      <h4 className="text-lg font-bold text-gray-900">
        {certif ? "Certification requise" : "Publiez d'abord un challenge"}
      </h4>
      <p className="text-sm text-gray-600 mt-2 leading-relaxed">
        {certif
          ? "Seules les entreprises certifiées peuvent contacter un talent."
          : "Pour contacter un talent ou voir ses coordonnées, vous devez avoir organisé ou publié au moins un challenge d'innovation sur TALENT INNOVANT."}{" "}
        Les profils restent consultables par toutes les entreprises.
      </p>
      {certif && demandee && (
        <p className="text-sm font-semibold text-orange-700 mt-3">
          Votre demande de certification est en cours d'examen.
        </p>
      )}
      {!(certif && demandee) && (
        <button
          onClick={() => {
            onClose();
            router.push("/home-entreprise");
          }}
          className="mt-5 w-full py-3 bg-orange-700 hover:bg-orange-800 text-white text-sm font-bold rounded-xl transition"
        >
          {certif ? "Demander la certification" : "Organiser un challenge"}
        </button>
      )}
    </div>
  );
}

// Les coordonnées sont demandées au serveur : sans droit, il répond 403 et rien n'est envoyé.
export function ContactModal({
  talent,
  onClose,
}: {
  talent: { id: number; name: string; profession?: string; avatar: string };
  onClose: () => void;
}) {
  const [state, setState] = useState<{
    status: "loading" | "ok" | "blocked" | "error";
    contact?: { email: string; telephone: string | null };
    raison?: Raison;
    demandee?: boolean;
  }>({ status: "loading" });

  useEffect(() => {
    let annule = false;
    apiFetch(`/talent/contact/${talent.id}`, { method: "GET" })
      .then((res) => {
        if (annule) return;
        if (res?.statut === 200)
          setState({ status: "ok", contact: res.contact });
        else if (res?.statut === 403)
          setState({
            status: "blocked",
            raison: res.raison,
            demandee: !!res.certification_demandee,
          });
        else setState({ status: "error" });
      })
      .catch(() => !annule && setState({ status: "error" }));
    return () => {
      annule = true;
    };
  }, [talent.id]);

  return (
    <div
      className="fixed inset-0 z-[700] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-black transition"
          aria-label="Fermer"
        >
          <X className="w-5 h-5" />
        </button>

        {state.status === "loading" && (
          <div className="py-16 flex justify-center">
            <Loader2 className="animate-spin text-orange-700" size={32} />
          </div>
        )}

        {state.status === "error" && (
          <p className="py-16 px-8 text-center text-sm text-red-500">
            Impossible de charger les coordonnées. Réessayez dans un instant.
          </p>
        )}

        {state.status === "blocked" && (
          <Blocage
            raison={state.raison ?? null}
            demandee={!!state.demandee}
            onClose={onClose}
          />
        )}

        {state.status === "ok" && state.contact && (
          <div className="p-8 text-center">
            <img
              src={talent.avatar}
              alt={talent.name}
              className="w-20 h-20 mx-auto rounded-full object-cover border-2 border-orange-100 mb-3"
            />
            <h4 className="text-xl font-bold text-gray-900 line-clamp-1">
              {talent.name}
            </h4>
            {talent.profession && (
              <p className="text-orange-600 font-semibold text-sm mb-6 line-clamp-1">
                {talent.profession}
              </p>
            )}
            <div className="space-y-3">
              <a
                href={`mailto:${state.contact.email}`}
                className="flex items-center justify-center gap-3 w-full py-4 bg-orange-50 text-orange-700 rounded-2xl font-bold hover:bg-orange-100 transition border border-orange-100 break-all px-3"
              >
                <Mail size={20} className="shrink-0" /> {state.contact.email}
              </a>
              <a
                href={
                  state.contact.telephone
                    ? `tel:${state.contact.telephone}`
                    : undefined
                }
                className="flex items-center justify-center gap-3 w-full py-4 bg-gray-50 text-gray-700 rounded-2xl font-bold hover:bg-gray-100 transition border border-gray-100"
              >
                <Phone size={20} /> {state.contact.telephone || "Non renseigné"}
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
