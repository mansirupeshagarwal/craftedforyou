"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CASES, type CaseId } from "@/lib/dermat/data";

type Subject = {
  id: string;
  name: string;
  createdAt: string;
  biologicalSex: string | null;
};

export default function SkaiadminImport() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sex, setSex] = useState<"Female" | "Male">("Female");
  const [caseId, setCaseId] = useState<CaseId>("A1");
  const [callLabel, setCallLabel] = useState("");

  async function openPanel() {
    setOpen(true);
    setError("");
    if (subjects.length) return;
    setLoading(true);
    try {
      const res = await fetch("/api/dermat/skaiadmin", { cache: "no-store" });
      const body = (await res.json().catch(() => null)) as { subjects?: Subject[]; error?: string } | null;
      if (!res.ok || !body?.subjects) {
        setError(body?.error || "Could not load profiles from skaiadmin.");
        return;
      }
      setSubjects(body.subjects);
      if (body.subjects[0]) selectSubject(body.subjects[0]);
    } catch {
      setError("Could not reach skaiadmin.");
    } finally {
      setLoading(false);
    }
  }

  function selectSubject(subject: Subject) {
    setSubjectId(subject.id);
    if (!subject.name.startsWith("web-")) setName(subject.name);
    if (subject.biologicalSex?.toLowerCase() === "male") setSex("Male");
    else if (subject.biologicalSex?.toLowerCase() === "female") setSex("Female");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/dermat/skaiadmin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId, name, phone, sex, caseId, callLabel }),
      });
      const body = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !body?.url) {
        setError(body?.error || "Could not import profile.");
        return;
      }
      router.push(body.url);
      router.refresh();
    } catch {
      setError("Could not import profile.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div style={{ marginBottom: 16 }}>
        <button type="button" className="dp-askbtn" onClick={() => void openPanel()}>
          Pull from skaiadmin
        </button>
      </div>
    );
  }

  return (
    <section className="dp-rxphoto" style={{ marginBottom: 20 }}>
      <div className="dp-rxphoto__head">
        <strong>Pull profile from skaiadmin</strong>
        <button type="button" className="dp-removebtn" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      {loading ? <p className="dp-note">Loading recent scans…</p> : null}
      {error ? <p className="dp-error">{error}</p> : null}
      {!loading && subjects.length ? (
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <label className="dp-row">
            <span>skaiadmin profile</span>
            <select
              value={subjectId}
              onChange={(e) => {
                const found = subjects.find((s) => s.id === e.target.value);
                if (found) selectSubject(found);
              }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.createdAt ? `(${new Date(s.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="dp-row">
            <span>Patient name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required />
          </label>
          <label className="dp-row">
            <span>Phone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" required />
          </label>
          <div className="dp-rxline">
            <label className="dp-row">
              <span>Sex</span>
              <select value={sex} onChange={(e) => setSex(e.target.value as "Female" | "Male")}>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </label>
            <label className="dp-row">
              <span>First sort</span>
              <select value={caseId} onChange={(e) => setCaseId(e.target.value as CaseId)}>
                {CASES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="dp-row">
              <span>Call time (optional)</span>
              <input value={callLabel} onChange={(e) => setCallLabel(e.target.value)} placeholder="e.g. 25 Dec, 4:00 pm" />
            </label>
          </div>
          <button type="submit" className="dp-askbtn" disabled={busy}>
            {busy ? "Importing…" : "Import patient"}
          </button>
        </form>
      ) : null}
    </section>
  );
}
