"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { X, Trophy, Globe, ChevronRight, ArrowLeft } from "lucide-react";
import CampagneConfigurator from "./CampagneConfigurator";

export default function ChallengeTypeModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
  solde?: number; // conservé pour ne pas toucher HomeClient ; le solde est lu côté serveur
}) {
  const [screen, setScreen] = useState<"choice" | "campagne">("choice");
  const [type, setType] = useState<"interne" | "externe">("interne");

  useEffect(() => {
    if (isOpen) setScreen("choice");
  }, [isOpen]);

  const choisir = (t: "interne" | "externe") => {
    setType(t);
    setScreen("campagne");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 backdrop-blur-md p-3 md:p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[2rem] shadow-2xl w-full overflow-hidden flex flex-col transition-all duration-500 ease-in-out"
        style={{
          maxWidth: screen === "campagne" ? "1080px" : "520px",
          maxHeight: "95vh",
        }}
      >
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b bg-slate-50/50 flex-shrink-0">
          <div className="flex items-center gap-4">
            {screen === "campagne" && (
              <button
                onClick={() => setScreen("choice")}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                aria-label="Retour"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <div>
              <h2 className="text-lg md:text-xl font-black text-slate-900">
                {screen === "choice"
                  ? "Que souhaitez-vous faire ?"
                  : "Configurer votre campagne"}
              </h2>
              <p className="text-sm text-slate-500">
                {screen === "choice"
                  ? "Sélectionnez le type de challenge à créer"
                  : `Challenge ${type} : choisissez vos canaux de diffusion, le prix se calcule automatiquement.`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div
          className={`flex-1 min-h-0 ${screen === "choice" ? "overflow-y-auto" : "flex flex-col"}`}
        >
          {screen === "choice" && (
            <div className="p-8 space-y-6">
              <button
                onClick={() => choisir("interne")}
                className="w-full group flex items-start gap-6 p-6 border-2 border-slate-200 hover:border-orange-400 bg-white hover:bg-orange-50/30 rounded-3xl transition-all text-left"
              >
                <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-orange-200 transition-colors">
                  <Trophy size={32} className="text-orange-700" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-black text-slate-900 text-lg">
                      Organiser un challenge
                    </h3>
                    <ChevronRight
                      size={20}
                      className="text-slate-400 group-hover:text-orange-700"
                    />
                  </div>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Créez un challenge hébergé directement sur Talent Innovant
                    avec formulaire, évaluation et résultats.
                  </p>
                </div>
              </button>

              <button
                onClick={() => choisir("externe")}
                className="w-full group flex items-start gap-6 p-6 border-2 border-slate-200 hover:border-slate-400 bg-white hover:bg-slate-50 rounded-3xl transition-all text-left"
              >
                <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-slate-200 transition-colors">
                  <Globe size={32} className="text-slate-700" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-black text-slate-900 text-lg">
                      Publier un challenge externe
                    </h3>
                    <ChevronRight
                      size={20}
                      className="text-slate-400 group-hover:text-slate-700"
                    />
                  </div>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Référencez un challenge qui se déroule sur une autre
                    plateforme avec un lien de participation.
                  </p>
                </div>
              </button>
            </div>
          )}

          {screen === "campagne" && (
            <CampagneConfigurator
              type={type}
              onBack={() => setScreen("choice")}
              onClose={onClose}
            />
          )}
        </div>
      </motion.div>
    </div>
  );
}
