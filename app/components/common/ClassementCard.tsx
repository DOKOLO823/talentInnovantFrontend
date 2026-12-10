"use client";

import { motion } from "framer-motion";
import { Trophy } from "lucide-react";

export const rangLabel = (rang: number) => (rang === 1 ? "1er" : `${rang}e`);

export default function ClassementCard({
  rang,
  exAequo,
  total,
  progression,
  phrase,
}: {
  rang: number;
  exAequo: boolean;
  total: number;
  progression: number;
  phrase: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-700 to-orange-500 p-6 text-white shadow-lg shadow-orange-700/20">
      <Trophy className="absolute -right-4 -top-4 h-32 w-32 text-white/10" />
      <p className="text-xs font-semibold uppercase tracking-widest text-orange-100">
        Rang sur TALENT INNOVANT
      </p>
      <p className="mt-2 text-4xl font-extrabold leading-none md:text-5xl">
        {rangLabel(rang)}
        {exAequo && (
          <span className="ml-2 text-base font-semibold text-orange-100 md:text-lg">
            (ex-aequo)
          </span>
        )}
        {total > 0 && (
          <span className="ml-2 text-lg font-semibold text-orange-100 md:text-xl">
            / {total}
          </span>
        )}
      </p>

      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-orange-100">
          <span>Progression dans le classement</span>
          <span>{progression}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/25">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progression}%` }}
            transition={{ duration: 1.1, ease: "circOut" }}
            className="h-full rounded-full bg-white"
          />
        </div>
        <p className="mt-2 text-xs text-orange-100">{phrase}</p>
      </div>
    </div>
  );
}
