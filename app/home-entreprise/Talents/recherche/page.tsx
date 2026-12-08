import { Suspense } from "react";
import TalentsRechercheClient from "./TalentsRechercheClient";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <TalentsRechercheClient />
    </Suspense>
  );
}
