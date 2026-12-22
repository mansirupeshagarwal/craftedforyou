import { Suspense } from "react";
import LoginClient from "./LoginClient";

export default function DermatLoginPage() {
  return (
    <Suspense fallback={<main className="dp-login">Loading…</main>}>
      <LoginClient />
    </Suspense>
  );
}
