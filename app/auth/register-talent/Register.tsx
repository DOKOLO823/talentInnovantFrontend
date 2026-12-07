"use client";
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { apiFetch } from "@/app/lib/api";
import domaines from "@/domaines.json";
import { useRouter } from "next/navigation";
import BackButton from "@/app/components/BackButton";
import { ArrowLeft, Check, ChevronDown, Eye, EyeOff } from "lucide-react";
import {
  readAuthContext,
  authQuery,
  type AuthContext,
} from "@/app/lib/authRedirect";
import {
  UNIVERSITES,
  INSTITUTION_OTHER,
  INSTITUTION_OTHER_LABEL,
} from "@/app/lib/institutions";

export default function Register() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [showRegions, setShowRegions] = useState(false);

  // select des domaines principaux
  const [showDomaineDropdown, setShowDomaineDropdown] = useState(false);

  const [errors, setErrors] = useState<any>({});

  const [showPassword, setShowPassword] = useState(false); // masqué par défaut, partagé par les 2 champs

  const scrollHaut = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const [authCtx, setAuthCtx] = useState<AuthContext>({});
  useEffect(() => {
    setAuthCtx(readAuthContext(window.location.search));
  }, []);

  const [form, setForm] = useState({
    nom: "",
    email: "",
    password: "",
    confirm: "",
    telephone: "",
    region: "",
    domaine_principal: "",
    domaines_secondaires: [] as string[],
    institution: "", // "" | id d'université | "other"
    institution_other: "",
  });

  // Fermer le dropdown si on clique ailleurs sur la page
  useEffect(() => {
    const handleClickOutside = () => setShowDomaineDropdown(false);
    if (showDomaineDropdown) {
      window.addEventListener("click", handleClickOutside);
    }
    return () => window.removeEventListener("click", handleClickOutside);
  }, [showDomaineDropdown]);

  // Récupérer l'objet complet du domaine sélectionné pour l'affichage
  const selectedDomaineObj = domaines.find(
    (d: any) => d.id.toString() === form.domaine_principal,
  );

  const CAMEROON_GEO = {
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

  useEffect(() => {
    const handleClickOutside = () => setShowRegions(false);
    if (showRegions) {
      window.addEventListener("click", handleClickOutside);
    }
    return () => window.removeEventListener("click", handleClickOutside);
  }, [showRegions]);

  const regions = Object.keys(CAMEROON_GEO);
  const filteredRegions = regions.filter((r) =>
    r.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleChange = (field: string, value: any) => {
    setForm({ ...form, [field]: value });
    // Effacer l'erreur du champ modifié
    if (errors[field]) {
      setErrors({ ...errors, [field]: "" });
    }
    // Effacer le message d'erreur général
    if (errorMessage) {
      setErrorMessage("");
    }
  };

  const validateStep1 = () => {
    const err: any = {};

    if (!form.nom) err.nom = "Le nom est requis";
    if (!form.email) err.email = "L'email est requis";
    if (!form.password) err.password = "Mot de passe requis";
    if (form.password !== form.confirm)
      err.confirm = "Les mots de passe ne correspondent pas";

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const validateStep2 = () => {
    const err: any = {};

    if (!form.domaine_principal)
      err.domaine_principal = "Choisissez votre domaine principal";

    if (form.domaines_secondaires.length > 3)
      err.domaines_secondaires = "Maximum 3 domaines secondaires";

    if (form.institution === INSTITUTION_OTHER) {
      const n = form.institution_other.trim();
      if (n.length > 0 && n.length < 2)
        err.institution_other = "Nom trop court";
    }

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const goNext = () => {
    if (step === 1) {
      if (validateStep1()) setStep(2);
      else scrollHaut();
    }
  };

  const goBack = () => {
    setStep(1);
    setErrorMessage("");
  };

  const handleSubmit = async () => {
    if (!validateStep2()) {
      scrollHaut();
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const payload = {
        statut: "talent",
        nom: form.nom,
        email: form.email,
        password: form.password,
        telephone: form.telephone || null,
        region: form.region || null,
        domaine_principal: parseInt(form.domaine_principal),
        domaines_secondaires: form.domaines_secondaires.map((id) =>
          parseInt(id),
        ),

        ...(/^\d+$/.test(form.institution)
          ? { institution_id: parseInt(form.institution) }
          : {}),
        ...(form.institution === INSTITUTION_OTHER &&
        form.institution_other.trim()
          ? { institution_other_name: form.institution_other.trim() }
          : {}),
        // ressource consultée avant l'inscription (transmise au lien de vérification e-mail)
        ...(authCtx.challenge_id
          ? {
              challenge_id: parseInt(authCtx.challenge_id),
              ...(authCtx.p ? { p: authCtx.p } : {}),
            }
          : {}),
        ...(authCtx.project_id
          ? { project_id: parseInt(authCtx.project_id) }
          : {}),
      };

      const response = await apiFetch("/inscription", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      // Si l'inscription réussit (statut 200)
      if (response.statut === 200) {
        setSuccessMessage(
          response.message ||
            "Inscription réussie. Vérifiez votre boite mail pour activer votre compte.",
        );
        // Redirection vers la page de vérification email avec l'email en paramètre
        router.push(
          `/auth/verify-email?email=${encodeURIComponent(form.email)}${authQuery(authCtx, "&")}`,
        );
      } else if (response.statut === 422) {
        // Erreurs de validation
        const backendErrors: any = {};
        if (response.errors) {
          Object.keys(response.errors).forEach((key) => {
            backendErrors[key] = response.errors[key][0];
          });
        }
        setErrors(backendErrors);
        setErrorMessage(response.message || "Erreur de validation");
      } else if (response.statut === 500) {
        // Erreur serveur
        setErrorMessage(
          response.message ||
            "Une erreur serveur est survenue. Veuillez réessayer.",
        );
      } else if (
        response.statut != 200 &&
        response.statut != 422 &&
        response.statut != 500
      ) {
        // Autres erreurs
        setErrorMessage(
          response.message || "Une erreur est survenue. Veuillez réessayer.",
        );
      }

      if (response.statut !== 200) scrollHaut();

      setLoading(false);
    } catch (error: any) {
      setLoading(false);
      setErrorMessage("Erreur réseau. Vérifiez votre connexion et réessayez.");
      scrollHaut();

      // Gestion des erreurs en fonction du statut
    }
  };

  const secondaryOptions = domaines.filter(
    (d) => d.id.toString() !== form.domaine_principal,
  );

  const toggleSecondary = (domaineId: string) => {
    const selected = form.domaines_secondaires;
    if (selected.includes(domaineId)) {
      setForm({
        ...form,
        domaines_secondaires: selected.filter((d) => d !== domaineId),
      });
    } else if (selected.length < 3) {
      setForm({
        ...form,
        domaines_secondaires: [...selected, domaineId],
      });
    }
  };

  return (
    <div className="w-full h-full">
      <div className="min-h-screen flex flex-col bg-white items-center justify-center bg-gray-50 py-6">
        <span className="float-left w-full pl-4">
          {" "}
          <BackButton m={0} />{" "}
        </span>
        <div className="w-full max-w-lg shadow-lg rounded-2xl p-6">
          {/* STEP INDICATOR */}
          <div className="flex justify-center mb-6">
            <div className="flex items-center gap-4">
              <div
                className={`h-3 w-3 rounded-full ${step === 1 ? "bg-orange-700" : "bg-gray-300"}`}
              />
              <div
                className={`h-3 w-3 rounded-full ${step === 2 ? "bg-orange-700" : "bg-gray-300"}`}
              />
            </div>
          </div>

          <h2 className="text-2xl font-semibold text-center text-gray-900 mb-2">
            Créez votre compte Talent
          </h2>
          <div className="w-full text-center text-xs relative -top-2">
            C'est simple et rapide !
          </div>

          {/* Message d'erreur général */}
          {errorMessage && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600 text-sm text-center">{errorMessage}</p>
            </div>
          )}

          {successMessage && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-600 text-sm text-center font-bold">
                {successMessage}
              </p>
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 40 }}
                transition={{ duration: 0.3 }}
              >
                {/* FORM STEP 1 */}
                <div className="space-y-4 mt-6">
                  <div>
                    <label className="block text-sm">Nom</label>
                    <input
                      type="text"
                      className="w-full mt-1 p-3 border rounded-lg"
                      value={form.nom}
                      onChange={(e) => handleChange("nom", e.target.value)}
                    />
                    {errors.nom && (
                      <span className="text-red-500 text-sm">{errors.nom}</span>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm">Email</label>
                    <input
                      type="email"
                      className="w-full mt-1 p-3 border rounded-lg"
                      value={form.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                    />
                    {errors.email && (
                      <span className="text-red-500 text-sm">
                        {errors.email}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm">Mot de passe</label>

                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        className="w-full mt-1 p-3 pr-12 border rounded-lg"
                        value={form.password}
                        onChange={(e) =>
                          handleChange("password", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 mt-0.5 text-gray-400 hover:text-gray-700"
                      >
                        {showPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>

                    {errors.password && (
                      <span className="text-red-500 text-sm">
                        {errors.password}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm">
                      Confirmer mot de passe
                    </label>

                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        className="w-full mt-1 p-3 pr-12 border rounded-lg"
                        value={form.confirm}
                        onChange={(e) =>
                          handleChange("confirm", e.target.value)
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword
                            ? "Masquer le mot de passe"
                            : "Afficher le mot de passe"
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 mt-0.5 text-gray-400 hover:text-gray-700"
                      >
                        {showPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )}
                      </button>
                    </div>

                    {errors.confirm && (
                      <span className="text-red-500 text-sm">
                        {errors.confirm}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm">
                      Téléphone (Whatsapp de préférence)
                    </label>
                    <input
                      type="number"
                      placeholder="Ex: 655624169"
                      className="w-full mt-1 p-3 border rounded-lg"
                      value={form.telephone}
                      onChange={(e) =>
                        handleChange("telephone", e.target.value)
                      }
                    />
                    {errors.telephone && (
                      <span className="text-red-500 text-sm">
                        {errors.telephone}
                      </span>
                    )}
                  </div>

                  {/* CHAMP REGION AVEC RECHERCHE */}
                  {/* <div className="relative">
                    <label className="block text-sm">Région de résidence</label>
                    <div
                      className="w-full mt-1 p-3 border rounded-lg cursor-pointer flex justify-between items-center bg-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowRegions(!showRegions);
                      }}
                    >
                      <span
                        className={
                          form.region ? "text-gray-900" : "text-gray-400"
                        }
                      >
                        {form.region || "Sélectionnez votre région"}
                      </span>
                      <span className="text-gray-400">▼</span>
                    </div>

                    {showRegions && (
                      <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-xl max-h-60 overflow-hidden flex flex-col">
                        <input
                          type="text"
                          placeholder="Rechercher une région..."
                          className="p-3 border-b outline-none focus:border-orange-700"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          autoFocus
                        />
                        <div className="overflow-y-auto">
                          {filteredRegions.length > 0 ? (
                            filteredRegions.map((region) => (
                              <div
                                key={region}
                                className="p-3 hover:bg-orange-50 cursor-pointer transition-colors"
                                onClick={() => {
                                  handleChange("region", region);
                                  setShowRegions(false);
                                  setSearchTerm("");
                                }}
                              >
                                {region}
                              </div>
                            ))
                          ) : (
                            <div className="p-3 text-gray-500 text-sm">
                              Aucune région trouvée
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {errors.region && (
                      <span className="text-red-500 text-sm">
                        {errors.region}
                      </span>
                    )}
                  </div> */}

                  <button
                    onClick={goNext}
                    className="w-full bg-orange-700 text-white py-3 rounded-lg mt-4 hover:bg-orange-600 transition"
                  >
                    Continuer
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.3 }}
              >
                {/* STEP 2 */}
                <div className="space-y-4 mt-6">
                  {/* DOMAINE PRINCIPAL (CUSTOM DROPDOWN MODERNE) */}
                  <div
                    className="relative"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Votre domaine principal{" "}
                      <span className="text-orange-700">*</span>
                    </label>

                    {/* Bouton d'ouverture du Select */}
                    <button
                      type="button"
                      onClick={() =>
                        setShowDomaineDropdown(!showDomaineDropdown)
                      }
                      className={`w-full p-3.5 text-left bg-white border rounded-xl flex items-center justify-between transition-all ${
                        showDomaineDropdown
                          ? "border-orange-700 ring-2 ring-orange-700/10"
                          : "border-gray-300 hover:border-gray-400"
                      }`}
                    >
                      <div className="pr-3">
                        {selectedDomaineObj ? (
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">
                              {selectedDomaineObj.nom}
                            </p>
                            {selectedDomaineObj.description && (
                              <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                                {selectedDomaineObj.description}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">
                            Sélectionnez votre domaine principal...
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        size={18}
                        className={`text-gray-400 shrink-0 transition-transform duration-200 ${
                          showDomaineDropdown
                            ? "rotate-180 text-orange-700"
                            : ""
                        }`}
                      />
                    </button>

                    {/* Liste des options */}
                    <AnimatePresence>
                      {showDomaineDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.15 }}
                          className="absolute z-30 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-xl max-h-72 overflow-y-auto divide-y divide-gray-100"
                        >
                          {domaines.map((d: any) => {
                            const isSelected =
                              d.id.toString() === form.domaine_principal;
                            return (
                              <div
                                key={d.id}
                                onClick={() => {
                                  const newId = d.id.toString();
                                  // Met à jour le domaine principal et le retire des secondaires si présent
                                  setForm({
                                    ...form,
                                    domaine_principal: newId,
                                    domaines_secondaires:
                                      form.domaines_secondaires.filter(
                                        (secId) => secId !== newId,
                                      ),
                                  });
                                  if (errors.domaine_principal) {
                                    setErrors({
                                      ...errors,
                                      domaine_principal: "",
                                    });
                                  }
                                  setShowDomaineDropdown(false);
                                }}
                                className={`p-3.5 cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                                  isSelected
                                    ? "bg-orange-50/80"
                                    : "hover:bg-gray-50"
                                }`}
                              >
                                <div className="space-y-1">
                                  <p
                                    className={`text-sm font-semibold ${
                                      isSelected
                                        ? "text-orange-700"
                                        : "text-gray-900"
                                    }`}
                                  >
                                    {d.nom}
                                  </p>
                                  {d.description && (
                                    <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">
                                      {d.description}
                                    </p>
                                  )}
                                </div>

                                {isSelected && (
                                  <Check
                                    size={18}
                                    className="text-orange-700 shrink-0 mt-0.5"
                                  />
                                )}
                              </div>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {errors.domaine_principal && (
                      <span className="text-red-500 text-xs mt-1 block">
                        {errors.domaine_principal}
                      </span>
                    )}
                  </div>

                  {/* DOMAINES SECONDAIRES */}
                  <div>
                    <label className="block text-sm font-medium">
                      Domaines secondaires (max 3)
                    </label>

                    <div className="grid grid-cols-2 gap-2 mt-2 max-h-60 overflow-y-auto">
                      {secondaryOptions.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => toggleSecondary(d.id.toString())}
                          className={`p-2 border rounded-lg text-sm ${
                            form.domaines_secondaires.includes(d.id.toString())
                              ? "bg-orange-700 text-white"
                              : "bg-gray-100 hover:bg-gray-200"
                          }`}
                        >
                          {d.nom}
                        </button>
                      ))}
                    </div>

                    {errors.domaines_secondaires && (
                      <span className="text-red-500 text-sm mt-1">
                        {errors.domaines_secondaires}
                      </span>
                    )}

                    {/* Selected */}
                    <div className="mt-3">
                      <p className="text-sm text-gray-600">Sélectionnés :</p>
                      <div className="flex gap-2 mt-1 flex-wrap">
                        {form.domaines_secondaires.map((domaineId) => {
                          const domaine = domaines.find(
                            (d) => d.id.toString() === domaineId,
                          );
                          return (
                            <span
                              key={domaineId}
                              className="px-3 py-1 bg-orange-700 text-white rounded-full text-xs"
                            >
                              {domaine?.nom}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* ÉTABLISSEMENT (facultatif) */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Établissement fréquenté{" "}
                      <span className="text-gray-400 font-normal"></span>
                    </label>
                    <select
                      value={form.institution}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          institution: e.target.value,
                          institution_other:
                            e.target.value === INSTITUTION_OTHER
                              ? form.institution_other
                              : "",
                        })
                      }
                      className="w-full p-3 border border-gray-300 rounded-xl bg-white text-sm outline-none focus:border-orange-700 focus:ring-2 focus:ring-orange-700/10"
                    >
                      <option value="">
                        Sélectionnez votre établissement...
                      </option>
                      {UNIVERSITES.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                      <option value={INSTITUTION_OTHER}>
                        {INSTITUTION_OTHER_LABEL}
                      </option>
                    </select>

                    {form.institution === INSTITUTION_OTHER && (
                      <input
                        type="text"
                        maxLength={150}
                        placeholder="Nom de votre établissement"
                        value={form.institution_other}
                        onChange={(e) =>
                          handleChange("institution_other", e.target.value)
                        }
                        className="mt-2 w-full p-3 border border-gray-300 rounded-xl text-sm outline-none focus:border-orange-700"
                      />
                    )}
                    {errors.institution_other && (
                      <span className="text-red-500 text-xs mt-1 block">
                        {errors.institution_other}
                      </span>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="mt-6 flex justify-between">
                    <button
                      onClick={goBack}
                      disabled={loading}
                      className="py-1 w-1/4 px-2 md:px-5 md:py-3 border rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
                    >
                      Retour
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="text-md w-2/3 md:text-xl py-2 px-2 md:px-5 md:py-3 bg-orange-700 text-white rounded-lg hover:bg-orange-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                    >
                      {loading ? (
                        <>
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          <span>Création...</span>
                        </>
                      ) : (
                        "Créer mon compte"
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-sm text-gray-600 mt-6">
            Vous avez déjà un compte ?{" "}
            <a
              href={"/auth/login" + authQuery(authCtx)}
              className="text-orange-700 font-medium hover:underline"
            >
              Se connecter
            </a>
          </p>

          <p className="p-2 w-full flex flex-row justify-center mt-3">
            <a
              href="/"
              className="text-orange-700 text-xs flex flex-row items-center gap-x-2 hover:underline font-semibold"
            >
              <ArrowLeft size={15} /> Retour à l'accueil
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
