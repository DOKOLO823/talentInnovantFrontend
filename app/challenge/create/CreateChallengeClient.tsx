"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast, Toaster } from "react-hot-toast";
import { apiFetch } from "@/app/lib/api";
import Stepper from "./Stepper";
import BackButton from "@/app/components/BackButton";

// Importation des composants de steps
import StepGeneralInfo from "./StepperGlobal";
import StepPlanning from "./steps/StepPlanning";
import StepOrganisation from "./steps/StepOrganisation";
import StepDomaines from "./steps/StepDomaines";
import StepDetailsChallenge from "./steps/StepInfo"; // Votre page "Détails structurels"
import Step2FormSelector from "./Step2FormSelector";
import Step2ChallengeForm from "@/app/components/challenge/Step2ChallengeForm";

import domainesJSON from "@/domaines.json";
import { details } from "framer-motion/client";

interface CreateChallengeClientProps {
  jurys: Array<{ id: number; name: string }>;
}

export default function CreateChallengeClient({
  jurys,
}: CreateChallengeClientProps) {
  const router = useRouter();

  const searchParams = useSearchParams();
  const typeChallenge = searchParams.get("typechallenge") || "entreprise";
  const isTalentChallenge = typeChallenge === "talent";

  const lieuCreation = searchParams.get("lieu");
  const needsCampagne =
    !isTalentChallenge &&
    (lieuCreation === "interne" || lieuCreation === "externe");
  const [campagne, setCampagne] = useState<any>(null);
  const [campagneChecked, setCampagneChecked] = useState(!needsCampagne);

  useEffect(() => {
    if (!needsCampagne) return;
    try {
      const raw = sessionStorage.getItem("ti_campagne");
      const parsed = raw ? JSON.parse(raw) : null;
      if (
        parsed?.token &&
        parsed?.type === lieuCreation &&
        parsed?.email &&
        parsed?.sms
      ) {
        setCampagne(parsed);
        setCampagneChecked(true);
        return;
      }
    } catch {}
    toast.error("Veuillez d'abord configurer votre campagne de diffusion.");
    router.replace("/home-entreprise");
  }, []);

  const [mainStep, setMainStep] = useState(1);
  const [subStep, setSubStep] = useState(1);
  const [formSubStep, setFormSubStep] = useState<"select" | "form">("select");
  const [direction, setDirection] = useState<"forward" | "backward">("forward");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // À chaque changement d'étape, on repart du haut de l'écran
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [mainStep, subStep, formSubStep]);

  const [challenge, setChallenge] = useState<any>({
    site: "talent innovant", // Garder cette valeur exacte
    typeevaluation: "Jury",
    diffuser: true,
    nombregagnant: [""],
    limite_soumissions: 1,
    portee_id: 1,
    is_official: false,
    domaines: [],
    // Initialisation des tableaux pour éviter les erreurs de mapping
    principe: [""],
    recompense: [""],
    critereevaluation: [""],
    publiccible: [""],
    nombrecontribution: 1, // Par défaut à 1
    criteres: [{ libelle: "", coefficient: 1 }], // Coef par défaut à 1
  });

  const [fields, setFields] = useState<any[]>([]);

  // ── Brouillon du formulaire (session seulement, lié au jeton de campagne) ──
  const draftKey = campagne?.token ? `ti_form_draft:${campagne.token}` : null;
  const [draftReady, setDraftReady] = useState(false);

  useEffect(() => {
    if (!draftKey) return;
    try {
      const raw = sessionStorage.getItem(draftKey);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length) setFields(parsed);
    } catch {}
    setDraftReady(true);
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey || !draftReady) return;
    try {
      // On ignore la ligne vide que le constructeur ajoute toujours en fin de liste
      const utiles = fields.filter(
        (f) =>
          f?.label?.trim() || (f?.options ?? []).some((o: string) => o?.trim()),
      );
      if (utiles.length)
        sessionStorage.setItem(draftKey, JSON.stringify(utiles));
      else sessionStorage.removeItem(draftKey);
    } catch {}
  }, [fields, draftKey, draftReady]);

  const draftCount = fields.filter((f) => f?.label?.trim()).length;

  // Correction ici : la condition doit matcher la valeur de l'input site
  const isInternal = challenge.site?.toLowerCase() === "talent innovant";
  const totalSubSteps = 5;

  const subStepTitles: Record<number, string> = {
    1: "Informations générales",
    2: "Planning et dates",
    3: "Organisation et évaluation",
    4: "Domaines du challenge",
    5: "Règles et récompenses",
  };

  // ==================== NAVIGATION ====================

  const goToNextSubStep = () => {
    if (subStep < totalSubSteps) {
      setDirection("forward");
      setSubStep(subStep + 1);
    } else {
      // Si on arrive au bout du Step 1
      if (isInternal) {
        setDirection("forward");
        setMainStep(2); // On passe à la configuration du formulaire
        setFormSubStep("select");
      } else {
        handleSubmit(); // Publication directe
      }
    }
  };

  const goToPreviousSubStep = () => {
    if (subStep > 1) {
      setDirection("backward");
      setSubStep(subStep - 1);
    }
  };

  const goBackToStep1 = () => {
    setDirection("backward");
    setMainStep(1);
    setSubStep(totalSubSteps);
  };

  // ==================== SOUMISSION (API) ====================

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const formData = new FormData();

      // ── Champs de base ──
      formData.append("titre", challenge.titre || "");
      formData.append("theme", challenge.theme || "");
      formData.append("description", challenge.description || "");
      formData.append("datefininscription", challenge.datefininscription || "");
      formData.append("datelancement", challenge.datelancement || "");
      formData.append("datefin", challenge.datefin || "");
      formData.append("site", challenge.site || "talent innovant");
      formData.append("typechallenge", typeChallenge);
      formData.append("is_official", challenge.is_official ? "1" : "0");
      formData.append(
        "typeevaluation_id",
        getTypeEvaluationId(challenge.typeevaluation),
      );
      formData.append("portee_id", (challenge.portee_id ?? 1).toString());

      if (needsCampagne && campagne) {
        // Le prix n'est JAMAIS envoyé : seul le backend le calcule
        formData.append(
          "campagne",
          JSON.stringify({
            email: campagne.email,
            sms: campagne.sms,
            promo: campagne.promo,
            sponsor: campagne.sponsor,
          }),
        );
        formData.append("soumission_token", campagne.token);
      }

      formData.append(
        "sms",
        challenge.sms && challenge.diffuser !== false ? "1" : "0",
      );
      formData.append(
        "nombrecontribution",
        (parseInt(challenge.nombrecontribution) || 1).toString(),
      );
      formData.append("details", challenge.details || "");

      if (challenge.jury_id)
        formData.append("jury_id", challenge.jury_id.toString());
      if (challenge.lieu) formData.append("lieu", challenge.lieu);
      if (challenge.region) formData.append("region", challenge.region);
      if (challenge.ville) formData.append("ville", challenge.ville);
      if (challenge.format) formData.append("format", challenge.format);

      if (photoFile) formData.append("photo", photoFile);

      // ── Helper pour tableaux ──
      const appendArray = (key: string, data: any[]) => {
        if (!data || !Array.isArray(data)) return;
        const clean = data.filter((item) => item && String(item).trim() !== "");
        clean.forEach((item, idx) =>
          formData.append(`${key}[${idx}]`, String(item)),
        );
      };

      // ── Tableaux simples ──
      appendArray("nombregagnant", challenge.nombregagnant);
      appendArray("domaines", challenge.domaines);

      // ── NOUVELLES TABLES ──

      // Jurys (multi)
      if (challenge.jurys && Array.isArray(challenge.jurys)) {
        challenge.jurys.forEach((juryId: number, idx: number) => {
          formData.append(`jurys[${idx}]`, String(juryId));
        });
      }

      // Régions
      if (challenge.regions && Array.isArray(challenge.regions)) {
        challenge.regions.forEach((region: string, idx: number) => {
          if (region.trim()) formData.append(`regions[${idx}]`, region);
        });
      }

      // Règles
      const reglesClean = (challenge.regles ?? []).filter(
        (r: string) => r && r.trim(),
      );
      reglesClean.forEach((regle: string, idx: number) => {
        formData.append(`regles[${idx}]`, regle);
      });

      // Récompenses
      const recompClean = (challenge.recompenses ?? []).filter(
        (r: string) => r && r.trim(),
      );
      recompClean.forEach((r: string, idx: number) => {
        formData.append(`recompenses[${idx}]`, r);
      });

      // Objectifs
      const objectifsClean = (challenge.objectifs ?? []).filter(
        (o: string) => o && o.trim(),
      );
      objectifsClean.forEach((o: string, idx: number) => {
        formData.append(`objectifs[${idx}]`, o);
      });

      // Profils recherchés
      const profilsClean = (challenge.profils ?? []).filter(
        (p: string) => p && p.trim(),
      );
      profilsClean.forEach((p: string, idx: number) => {
        formData.append(`profils[${idx}]`, p);
      });

      // Critères avec coefficients
      if (challenge.criteres && Array.isArray(challenge.criteres)) {
        challenge.criteres
          .filter((c: any) => c.libelle && c.libelle.trim())
          .forEach((critere: any, idx: number) => {
            formData.append(`criteres[${idx}][libelle]`, critere.libelle);

            // On convertit en entier.
            // Si c'est une chaîne vide ou du texte, parseInt renvoie NaN.
            // Le "|| 1" prend alors le relais pour forcer la valeur par défaut.
            const coefficientSecurise =
              parseInt(String(critere.coefficient)) || 1;

            formData.append(
              `criteres[${idx}][coefficient]`,
              String(coefficientSecurise),
            );
          });
      }

      // ── Formulaire dynamique (Step 2) ──
      if (isInternal) {
        const cleanedFields = fields.filter(
          (f) => f.label && f.label.trim() !== "",
        );
        cleanedFields.forEach((field, index) => {
          formData.append(`fields[${index}][label]`, field.label);
          formData.append(`fields[${index}][type]`, field.type);
          formData.append(
            `fields[${index}][is_required]`,
            field.is_required ? "1" : "0",
          );
          if (field.options?.length) {
            const cleanOpts = field.options.filter(
              (o: string) => o && o.trim(),
            );
            cleanOpts.forEach((opt: string, optIdx: number) => {
              formData.append(`fields[${index}][options][${optIdx}]`, opt);
            });
          }
        });
      }

      const endpoint = isTalentChallenge ? "/challenges-talent" : "/challenges";
      const response = await apiFetch(endpoint, {
        method: "POST",
        body: formData,
      });

      if (response.statut === 200 || response.status === true) {
        toast.success("Challenge publié avec succès !");
        try {
          sessionStorage.removeItem("ti_campagne");
        } catch {}
        if (isTalentChallenge) {
          router.push("/communaute/meschallenges");
        } else {
          router.push("/home-entreprise/Challenges");
        }
      } else {
        toast.error(response.message || "Erreur lors de la publication");
      }
    } catch (error: any) {
      toast.error(error.message || "Erreur réseau");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTypeEvaluationId = (type: string): string => {
    const mapping: Record<string, string> = {
      Jury: "2",
      Vote: "1",
      Hybride: "3",
    };
    return mapping[type] || "2";
  };

  if (!campagneChecked) return null;

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      <Toaster position="top-right" />
      <div className="max-w-6xl mx-auto px-0 md:px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <BackButton />
          {/* Affichage du Badge Mode */}
          {/* <span className={`text-[10px] font-bold uppercase px-3 py-1 rounded-full border ${isInternal ? 'bg-orange-50 border-orange-200 text-orange-700' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                Mode: {isInternal ? 'Interne (Formulaire Talent)' : 'Externe'}
            </span> */}
        </div>

        <Stepper
          currentStep={mainStep}
          currentSubStep={mainStep === 1 ? subStep : undefined}
          totalSubSteps={totalSubSteps}
          mainStepTitle={
            mainStep === 1 ? subStepTitles[subStep] : "Configuration Formulaire"
          }
        />

        <div className="bg-white border border-slate-200 rounded-md shadow-sm py-8 px-4 md:p-12 animate-fadeIn">
          {/* STEP 1 : LE TUNNEL D'INFOS (5 SOUS-ETAPES) */}
          {mainStep === 1 && (
            <>
              {subStep === 1 && (
                <StepGeneralInfo
                  data={challenge}
                  onChange={setChallenge}
                  photoFile={photoFile}
                  setPhotoFile={setPhotoFile}
                  photoPreview={photoPreview}
                  setPhotoPreview={setPhotoPreview}
                  onNext={() =>
                    challenge.titre && challenge.description
                      ? goToNextSubStep()
                      : toast.error("Titre et Description requis")
                  }
                />
              )}

              {subStep === 2 && (
                <StepPlanning
                  data={challenge}
                  onChange={setChallenge}
                  onNext={goToNextSubStep}
                  onBack={goToPreviousSubStep}
                />
              )}

              {subStep === 3 && (
                <StepOrganisation
                  data={challenge}
                  onChange={setChallenge}
                  // jurys={jurys}
                  onNext={goToNextSubStep}
                  onBack={goToPreviousSubStep}
                />
              )}

              {subStep === 4 && (
                <StepDomaines
                  data={challenge}
                  onChange={setChallenge}
                  domaines={domainesJSON}
                  onNext={goToNextSubStep}
                  onBack={goToPreviousSubStep}
                />
              )}

              {subStep === 5 && (
                <StepDetailsChallenge
                  data={challenge}
                  onChange={setChallenge}
                  onNext={goToNextSubStep} // Déclenche goToNextSubStep qui arbitre selon isInternal
                  onSubmit={handleSubmit}
                  onBack={goToPreviousSubStep}
                  isSubmitting={isSubmitting}
                  forCreate={true}
                />
              )}
            </>
          )}

          {/* STEP 2 : FORMULAIRE (UNIQUEMENT SI INTERNAL) */}
          {mainStep === 2 && isInternal && (
            <>
              {formSubStep === "select" && (
                <Step2FormSelector
                  draftCount={draftCount}
                  onContinue={() => setFormSubStep("form")}
                  onBack={goBackToStep1}
                  onEmpty={() => {
                    setFields([]);
                    setFormSubStep("form");
                  }}
                  onTemplate={(tplFields: any[]) => {
                    // Copie profonde : le modèle de la bibliothèque n'est jamais modifié
                    setFields(
                      tplFields.map((f) => ({
                        ...f,
                        options: [...(f.options ?? [])],
                      })),
                    );
                    setFormSubStep("form");
                  }}
                />
              )}

              {formSubStep === "form" && (
                <Step2ChallengeForm
                  fields={fields}
                  setFields={setFields}
                  onBack={() => setFormSubStep("select")}
                  onSubmit={handleSubmit}
                  isSubmitting={isSubmitting}
                  forCreate={true}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
