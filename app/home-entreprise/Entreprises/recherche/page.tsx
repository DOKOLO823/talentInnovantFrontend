import { Suspense } from "react";
import EntreprisesRechercheClient from "./EntreprisesRechercheClient";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EntreprisesRechercheClient />
    </Suspense>
  );
}
