"use client";

import { useState } from "react";
import FormTemplateCard from "./FormTemplateCard";
import { FORM_TEMPLATES } from "./templates";

interface Step2FormSelectorProps {
  draftCount: number;
  onContinue: () => void;
  onEmpty: () => void;
  onTemplate: (fields: any[]) => void;
  onBack: () => void;
}

type Pending =
  | { kind: "empty" }
  | { kind: "template"; fields: any[]; titre: string }
  | null;

export default function Step2FormSelector({
  draftCount,
  onContinue,
  onEmpty,
  onTemplate,
  onBack,
}: Step2FormSelectorProps) {
  const [pending, setPending] = useState<Pending>(null);
  const hasDraft = draftCount > 0;

  const demanderVierge = () =>
    hasDraft ? setPending({ kind: "empty" }) : onEmpty();
  const demanderModele = (t: any) =>
    hasDraft
      ? setPending({ kind: "template", fields: t.fields, titre: t.title })
      : onTemplate(t.fields);

  const confirmer = () => {
    if (!pending) return;
    const p = pending;
    setPending(null);
    if (p.kind === "empty") onEmpty();
    else onTemplate(p.fields);
  };

  return (
    <div className="space-y-10 animate-fadeIn">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">
          Formulaire de participation
        </h2>
        <p className="text-gray-500 mt-2">
          Choisissez comment créer le formulaire pour vos participants
        </p>
      </div>

      {/* Option A : continuer le brouillon */}
      {hasDraft && (
        <button
          onClick={onContinue}
          className="w-full text-left border-2 border-orange-600 bg-orange-50/50 rounded-2xl p-6 hover:bg-orange-50 transition"
        >
          <p className="text-lg font-bold text-orange-700">
            Continuer mon brouillon ({draftCount} champ
            {draftCount > 1 ? "s" : ""})
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Reprenez votre formulaire exactement là où vous l'avez laissé.
          </p>
        </button>
      )}

      {/* Option C : recommencer de zéro */}
      <button
        onClick={demanderVierge}
        className="w-full border-2 border-dashed border-gray-300 rounded-2xl p-8 
        hover:border-orange-600 hover:bg-orange-50/30 transition-all group"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center group-hover:bg-orange-200 transition">
            <svg
              className="w-7 h-7 text-orange-700"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold text-gray-900 group-hover:text-orange-700 transition">
              {hasDraft
                ? "Recommencer un formulaire vierge"
                : "Personnaliser un formulaire à partir de zéro"}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Créez chaque champ selon vos besoins spécifiques
            </p>
          </div>
        </div>
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-4 text-sm text-gray-500 font-medium">
            ou choisissez un modèle
          </span>
        </div>
      </div>

      {/* Option B : modèles */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-6">
          Modèles de formulaires
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FORM_TEMPLATES.map((template) => (
            <FormTemplateCard
              key={template.id}
              template={template}
              onUse={() => demanderModele(template)}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-start pt-6 border-t">
        <button type="button" onClick={onBack} className="btn-outline">
          ← Retour aux informations
        </button>
      </div>

      {/* Confirmation avant de remplacer un brouillon */}
      {pending && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setPending(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-gray-900">
              Remplacer votre brouillon ?
            </h3>
            <p className="text-sm text-gray-600 mt-2 leading-relaxed">
              Votre brouillon contient {draftCount} champ
              {draftCount > 1 ? "s" : ""}. Il sera définitivement remplacé par{" "}
              {pending.kind === "empty"
                ? "un formulaire vierge"
                : `le modèle « ${pending.titre} »`}
              .
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={confirmer}
                className="w-full py-3 bg-orange-700 hover:bg-orange-800 text-white font-bold rounded-xl text-sm transition"
              >
                Remplacer mon brouillon
              </button>
              <button
                onClick={() => setPending(null)}
                className="w-full py-2.5 text-sm font-bold text-gray-500 hover:text-gray-800 transition"
              >
                Garder mon brouillon
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
