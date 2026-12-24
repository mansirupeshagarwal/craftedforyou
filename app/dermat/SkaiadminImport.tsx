"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CASES, type CaseId } from "@/lib/dermat/data";

type Subject = {
  id: string;
  name: string;
  phone: string | null;
  createdAt: string;
  biologicalSex: string | null;
};

type Score = { key: string; label: string; score: number };

const isCodeName = (name: string) => name.startsWith("guest_") || name.startsWith("web-");

function scanWhen(createdAt: string) {
  if (!createdAt) return "";
  const hasZone = /z|[+-]\d\d:?\d\d$/i.test(createdAt);
  const date = new Date(createdAt.replace(" ", "T") + (hasZone ? "" : "Z"));
  return Number.isNaN(date.getTime())
    ? createdAt
    : date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function optionLabel(s: Subject) {
  const parts: string[] = [];
  if (s.name && !isCodeName(s.name)) parts.push(s.name);
  if (s.phone) parts.push(s.phone);
  const when = scanWhen(s.createdAt);
  if (when) parts.push(when);
  if (s.biologicalSex) parts.push(s.biologicalSex);
  parts.push(`#${s.id.slice(0, 8)}`);
  return parts.join(" · ");
}

export default function SkaiadminImport() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [query, setQuery] = useState("");
  const [hint, setHint] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sex, setSex] = useState<"Female" | "Male">("Female");
  const [caseId, setCaseId] = useState<CaseId>("A1");
  const [callLabel, setCallLabel] = useState("");

  async function loadSubjects(q = "") {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/dermat/skaiadmin?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const body = (await res.json().catch(() => null)) as { subjects?: Subject[]; error?: string } | null;
      if (!res.ok || !body?.subjects) {
        setError(body?.error || "Could not load profiles from skaiadmin.");
        return;
      }
      setSubjects(body.subjects);
      if (body.subjects.length === 1) selectSubject(body.subjects[0]);
      else if (body.subjects.length && !body.subjects.some((s) => s.id === subjectId)) selectSubject(body.subjects[0]);
    } catch {
      setError("Could not reach skaiadmin.");
    } finally {
      setLoading(false);
    }
  }

  async function openPanel() {
    setOpen(true);
    if (!subjects.length) await loadSubjects("");
  }

  /** Fills sex (and name/phone when skaiadmin has them) and suggests the first sort from the lowest score. */
  function selectSubject(subject: Subject) {
    setSubjectId(subject.id);
    setHint("");
    if (subject.biologicalSex?.toLowerCase() === "male") setSex("Male");
    else if (subject.biologicalSex?.toLowerCase() === "female") setSex("Female");
    if (subject.name && !isCodeName(subject.name)) setName(subject.name);
    if (subject.phone) setPhone(subject.phone);
    void (async () => {
      try {
        const res = await fetch(`/api/dermat/skaiadmin?subjectId=${encodeURIComponent(subject.id)}`, { cache: "no-store" });
        if (!res.ok) return;
        const body = (await res.json().catch(() => null)) as { scores?: Score[] } | null;
        const scores = body?.scores;
        if (!scores?.length) return;
        const lowest = [...scores].sort((a, b) => a.score - b.score)[0];
        const byKey = (key: string) => scores.find((s) => s.key === key)?.score ?? 100;
        const acne = byKey("breakouts");
        const pigmentation = Math.min(byKey("pigmentation"), byKey("evenness"), byKey("dark-circles"));
        const category = acne <= pigmentation ? "A" : "P";
        const tier = lowest.score <= 40 ? "2" : "1";
        const suggested = `${category}${tier}` as CaseId;
        setCaseId(suggested);
        setHint(
          `Lowest score: ${lowest.label} ${lowest.score}/100 — suggested first sort: ${CASES.find((c) => c.id === suggested)?.label ?? suggested}. You can change it.`,
        );
      } catch {
        // The suggestion is a nicety; importing still works without it.
      }
    })();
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

  const selected = subjects.find((s) => s.id === subjectId);
  const needsManualNamePhone = selected ? isCodeName(selected.name) && !selected.phone : false;

  return (
    <section className="dp-rxphoto" style={{ marginBottom: 20 }}>
      <div className="dp-rxphoto__head">
        <strong>Pull profile from skaiadmin</strong>
        <button type="button" className="dp-removebtn" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      <div className="dp-rxline" style={{ marginTop: 12 }}>
        <label className="dp-row">
          <span>Search name or phone</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Anshika or 75053…"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void loadSubjects(query);
              }
            }}
          />
        </label>
        <button type="button" className="dp-textbtn" onClick={() => void loadSubjects(query)} disabled={loading}>
          {loading ? "Searching…" : "Search"}
        </button>
        <button
          type="button"
          className="dp-textbtn"
          onClick={() => {
            setQuery("");
            void loadSubjects("");
          }}
          disabled={loading}
        >
          Newest scans
        </button>
      </div>
      {error ? <p className="dp-error">{error}</p> : null}
      {!loading && !subjects.length ? <p className="dp-note">No scans match. Try a different search.</p> : null}
      {subjects.length ? (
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
                  {optionLabel(s)}
                </option>
              ))}
            </select>
          </label>
          {needsManualNamePhone ? (
            <p className="dp-hint">This website scan has no name/phone saved in skaiadmin — type them below.</p>
          ) : null}
          {hint ? <p className="dp-hint">{hint}</p> : null}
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
