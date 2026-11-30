"use client";

// Action de collaboration unique (carte talent, talents récemment actifs…) :
// état -> bouton / badge / lien, et fenêtre de demande partagée avec le profil.

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, MessageSquare, UserPlus } from "lucide-react";
import CollaborationRequestModal from "./CollaborationRequestModal";

export type CollabEtat = "none" | "sent" | "received" | "active" | "self";

export default function CollabAction({
  userId,
  name,
  avatarUrl,
  disponible = true,
  etat,
  onSent,
  compact = false,
}: {
  userId: number;
  name?: string;
  avatarUrl: string;
  disponible?: boolean;
  etat: CollabEtat;
  onSent?: (id: number) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  const current: CollabEtat = etat === "none" && sent ? "sent" : etat;
  const base = `w-full ${compact ? "py-2 text-xs" : "py-2 md:py-2.5 text-xs md:text-sm"} px-4 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition`;

  const body: Record<CollabEtat, ReactNode> = {
    self: (
      <div
        className={`${base} border border-slate-100 bg-slate-50 text-slate-500`}
      >
        Vous
      </div>
    ),
    active: (
      <div
        className={`${base} border border-green-100 bg-green-50 text-green-700`}
      >
        <CheckCircle2 size={14} /> Collaborateur
      </div>
    ),
    sent: (
      <div
        className={`${base} border border-orange-100 bg-orange-50 text-orange-700`}
      >
        <Clock size={14} /> En attente
      </div>
    ),
    received: (
      <Link
        href="/reseau"
        className={`${base} border border-blue-100 bg-blue-50 text-blue-700 hover:bg-blue-100`}
      >
        <MessageSquare size={14} /> Voir la demande
      </Link>
    ),
    none: (
      <button
        disabled={!disponible}
        onClick={() => setOpen(true)}
        className={`${base} ${
          disponible
            ? "bg-orange-700 text-white hover:bg-orange-800 active:scale-[0.98]"
            : "cursor-not-allowed bg-slate-100 text-slate-400"
        }`}
      >
        {disponible ? (
          <>
            <UserPlus size={14} /> Collaborer
          </>
        ) : (
          "Indisponible"
        )}
      </button>
    ),
  };

  return (
    <>
      {body[current]}
      <CollaborationRequestModal
        open={open}
        onClose={() => setOpen(false)}
        recipientId={userId}
        name={name}
        avatarUrl={avatarUrl}
        onSent={() => {
          setSent(true);
          onSent?.(userId);
        }}
      />
    </>
  );
}
