import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { homePatients } from "@/lib/dermat/patients";
import { requireDermatPage } from "@/lib/dermat/session";
import SkaiadminImport from "./SkaiadminImport";

async function PatientCards() {
  await connection();
  await requireDermatPage();
  const patients = await homePatients();

  return (
    <ul className="dp-cards">
      {patients.map((p) => (
        <li key={p.id}>
          <Link href={`/dermat/${p.id}`} className="dp-card">
            {p.photo ? <img src={`/api/dermat/file?p=${p.photo}&v=face2`} alt="" /> : null}
            <div>
              <strong>
                {p.name} <span aria-hidden>↗</span>
              </strong>
              <p>{p.homeLine}</p>
              <p className="dp-card__call">{p.callLabel ?? "No call time yet"}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DermatHomePage() {
  return (
    <main className="dp-home">
      <header className="dp-top">
        <img src="/images/unfilter-you-logo.png" alt="Unfilter You" className="dp-logo" />
      </header>
      <h1>
        Your <em>patients</em>
      </h1>
      <SkaiadminImport />
      <Suspense fallback={<p>Loading patients…</p>}>
        <PatientCards />
      </Suspense>
      <p className="dp-foot">Confidential. A scan is a first sort, not a diagnosis. The doctor decides the case and any prescription.</p>
    </main>
  );
}
