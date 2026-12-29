"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginClient() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/dermat/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.status === 429 ? "Too many tries. Wait 15 minutes." : "Wrong password.");
      return;
    }
    const next = params.get("next") ?? "";
    router.replace(/^\/dermat(\/|$)/.test(next) ? next : "/dermat");
    router.refresh();
  }

  return (
    <main className="dp-login">
      <img src="/images/unfilter-you-logo.png" alt="Unfilter You" className="dp-logo" />
      <h1>Dermat panel</h1>
      <p>Private. For the dermatologist call only.</p>
      <form onSubmit={onSubmit}>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error ? <p className="dp-error">{error}</p> : null}
        <button type="submit" disabled={busy}>
          {busy ? "Checking…" : "Open panel"}
        </button>
      </form>
    </main>
  );
}
