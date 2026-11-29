"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/app/lib/api";
import { getProvenanceParam } from "../../lib/provenance";

export type AuthContext = { challenge_id?: string; project_id?: string; p?: string };

const ID_RE = /^[1-9]\d{0,9}$/;
const PROV = ["w", "f", "l"]; // p garde son sens d'origine (provenance) : aucune nouvelle signification

/** Lit et nettoie challenge_id / project_id / p dans une query string. */
export function readAuthContext(search: string): AuthContext {
  const sp = new URLSearchParams(search);
  const c = sp.get("challenge_id");
  const pr = sp.get("project_id");
  const p = sp.get("p");
  if (c && ID_RE.test(c)) return { challenge_id: c, ...(p && PROV.includes(p) ? { p } : {}) };
  if (pr && ID_RE.test(pr)) return { project_id: pr };
  return {};
}

export function authQuery(ctx: AuthContext, lead: "?" | "&" = "?"): string {
  const sp = new URLSearchParams();
  if (ctx.challenge_id) {
    sp.set("challenge_id", ctx.challenge_id);
    if (ctx.p) sp.set("p", ctx.p);
  } else if (ctx.project_id) {
    sp.set("project_id", ctx.project_id);
  }
  const s = sp.toString();
  return s ? lead + s : "";
}

/** Contexte déduit de la page courante : détail challenge ou détail projet uniquement. */
export function currentResourceContext(): AuthContext {
  if (typeof window === "undefined") return {};
  const path = window.location.pathname.replace(/\/+$/, "");
  const c = path.match(/^\/challenge\/(\d+)$/);
  if (c && ID_RE.test(c[1])) {
    const p = getProvenanceParam(c[1]);
    return { challenge_id: c[1], ...(p ? { p } : {}) };
  }
  const pr = path.match(/^\/communaute\/projets\/(\d+)$/);
  if (pr && ID_RE.test(pr[1])) return { project_id: pr[1] };
  return {};
}

export const loginHref = () => "/auth/login" + authQuery(currentResourceContext());
export const registerHref = () => "/auth/register-talent" + authQuery(currentResourceContext());

/** Liens connexion / inscription qui conservent la ressource consultée. */
export function useAuthHrefs() {
  const [h, setH] = useState({ login: "/auth/login", register: "/auth/register-talent" });
  useEffect(() => {
    setH({ login: loginHref(), register: registerHref() });
  }, []);
  return h;
}

const withTimeout = <T>(p: Promise<T>, ms = 4000): Promise<T> =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

/**
 * Destination après authentification. Jamais d'URL externe : on reconstruit nous-mêmes
 * /challenge/{id} ou /communaute/projets/{id}, après avoir vérifié que la ressource existe.
 * null = comportement actuel (accueil).
 */
export async function resolveAuthTarget(ctx: AuthContext): Promise<string | null> {
  try {
    if (ctx.challenge_id) {
      const res: any = await withTimeout(apiFetch(`/challenge/details/${ctx.challenge_id}`, { method: "GET" }));
      if (res?.statut === 200) return `/challenge/${ctx.challenge_id}` + (ctx.p ? `?p=${ctx.p}` : "");
      return null;
    }
    if (ctx.project_id) {
      const res: any = await withTimeout(apiFetch(`/communaute/posts/${ctx.project_id}`, { method: "GET" }));
      if (res?.statut === 200) return `/communaute/projets/${ctx.project_id}`;
    }
  } catch {
    /* repli sécurisé */
  }
  return null;
}