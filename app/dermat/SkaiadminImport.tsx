"use client";

import { useRef, useState } from "react";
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
    : `${date.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST`;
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
  const [filter, setFilter] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sex, setSex] = useState<"Female" | "Male" | "">("");
  const [caseId, setCaseId] = useState<CaseId | "">("");
  const selectedRef = useRef("");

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
    selectedRef.current = subject.id;
    setCaseId("");
    setError("");
    setSex(subject.biologicalSex === "Male" || subject.biologicalSex === "Female" ? subject.biologicalSex : "");
    if (subject.name && !isCodeName(subject.name)) setName(subject.name);
    if (subject.phone) setPhone(subject.phone);
    void (async () => {
      try {
        const res = await fetch(`/api/dermat/skaiadmin?subjectId=${encodeURIComponent(subject.id)}`, { cache: "no-store" });
        const body = (await res.json().catch(() => null)) as { scores?: Score[]; error?: string } | null;
        // Ignore a slow reply for a scan that is no longer selected.
        if (selectedRef.current !== subject.id) return;
        const scores = body?.scores;
        if (!res.ok || !scores?.length) {
          setError(body?.error || "Could not read this scan's scores.");
          return;
        }
        const lowest = [...scores].sort((a, b) => a.score - b.score)[0];
        const byKey = (key: string) => scores.find((s) => s.key === key)?.score ?? 100;
        const acne = byKey("breakouts");
        const pigmentation = Math.min(byKey("pigmentation"), byKey("evenness"), byKey("dark-circles"));
        const category = acne <= pigmentation ? "A" : "P";
        const tier = lowest.score <= 40 ? "2" : "1";
        setCaseId(`${category}${tier}` as CaseId);
      } catch {
        if (selectedRef.current === subject.id) setError("Could not read this scan's scores.");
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
        body: JSON.stringify({ subjectId, name, phone, sex, caseId }),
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

  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? subjects.filter((s) => `${optionLabel(s)} ${s.id}`.toLowerCase().includes(needle))
    : subjects;

  return (
    <section className="dp-rxphoto" style={{ marginBottom: 20 }}>
      <div className="dp-rxphoto__head">
        <strong>Pull from skaiadmin</strong>
        <button type="button" className="dp-removebtn" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      {loading ? <p className="dp-note">Loading recent scans…</p> : null}
      {error ? <p className="dp-error">{error}</p> : null}
      {!loading && subjects.length ? (
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <input
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              const q = e.target.value.trim().toLowerCase();
              const next = q ? subjects.filter((s) => `${optionLabel(s)} ${s.id}`.toLowerCase().includes(q)) : subjects;
              if (next[0] && !next.some((s) => s.id === subjectId)) selectSubject(next[0]);
            }}
            placeholder="Filter scans (date, sex, or #id)"
            style={{ width: "100%", border: "1px solid rgba(31, 42, 77, 0.14)", borderRadius: 10, padding: "10px 12px", background: "#fff", font: "inherit" }}
          />
          <label className="dp-row">
            <span>Scan</span>
            <select
              value={subjectId}
              onChange={(e) => {
                const found = visible.find((s) => s.id === e.target.value);
                if (found) selectSubject(found);
              }}
            >
              {visible.map((s) => (
                <option key={s.id} value={s.id}>
                  {optionLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <div className="dp-rxline">
            <label className="dp-row">
              <span>Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Patient name" required />
            </label>
            <label className="dp-row">
              <span>Phone</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" required />
            </label>
          </div>
          {subjects.find((s) => s.id === subjectId)?.biologicalSex ? null : (
            <label className="dp-row">
              <span>Sex</span>
              <select value={sex} onChange={(e) => setSex(e.target.value as "Female" | "Male")} required>
                <option value="" disabled>
                  Choose
                </option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </label>
          )}
          {caseId ? <p className="dp-hint">First sort: {CASES.find((c) => c.id === caseId)?.label}. The doctor can change it.</p> : null}
          <button type="submit" className="dp-askbtn" disabled={busy || !visible.length || !caseId || !sex}>
            {busy ? "Importing…" : caseId || error ? "Import patient" : "Reading scan…"}
          </button>
        </form>
      ) : null}
    </section>
  );
}
