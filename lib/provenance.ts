export type Provenance = "WhatsApp" | "Facebook" | "LinkedIn" | "TALENT INNOVANT";
export type ProvParam = "w" | "f" | "l";

export const PROVENANCE_DEFAULT: Provenance = "TALENT INNOVANT";
export const PARAM_TO_PROVENANCE: Record<ProvParam, Provenance> = {
  w: "WhatsApp",
  f: "Facebook",
  l: "LinkedIn",
};

// Fichiers à déposer dans /public (leur absence est gérée sans erreur)
export const PROVENANCE_LOGOS: Record<Provenance, string> = {
  WhatsApp: "/assets/images/provenance/whatsapp.svg",
  Facebook: "/assets/images/provenance/facebook.svg",
  LinkedIn: "/assets/images/provenance/linkedin.svg",
  "TALENT INNOVANT": "/assets/images/provenance/talent-innovant.svg",
};

const isParam = (v: any): v is ProvParam => v === "w" || v === "f" || v === "l";

/** Paramètre p de l'URL (minuscules strictes), conservé en sessionStorage pendant la navigation. null = défaut. */
export function getProvenanceParam(challengeId: string | number): ProvParam | null {
  if (typeof window === "undefined") return null;
  const key = `ti_prov:${challengeId}`;
  try {
    const p = new URLSearchParams(window.location.search).get("p");
    if (isParam(p)) {
      sessionStorage.setItem(key, p);
      return p;
    }
    const stored = sessionStorage.getItem(key);
    return isParam(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** Identifiant anonyme du navigateur (aucune donnée personnelle). Les visiteurs uniques restent une estimation. */
export function getVisitorId(): string {
  try {
    let id = localStorage.getItem("ti_vid");
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("ti_vid", id);
    }
    return id;
  } catch {
    return "";
  }
}