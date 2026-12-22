"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HomeIcon } from "@/components/Icons";
import {
  CASE_MEDICINES,
  CASES,
  PRESCRIPTION_GEL_IDS,
  PRODUCTS,
  amazonCartUrl,
  amazonProductUrl,
  caseById,
  medicineById,
  scoreTone,
  type CaseId,
  type Patient,
  type ProductId,
  type RoutineItem,
} from "@/lib/dermat/data";

type Tab = "consult" | "haut";

type Saved = {
  caseId: CaseId;
  selectedMeds: string[];
  doses: Record<string, string>;
  extraMed: string;
  morning: RoutineItem[];
  night: RoutineItem[];
  uses: Record<string, string>;
  callTime: string;
  under18: boolean;
  pregnant: boolean;
  doctorName: string;
  regNo: string;
  date: string;
  note: string;
  signature: string;
};

function storageKey(id: string) {
  return `cfy-dermat-${id}`;
}

function todayLabel() {
  return "22 Dec 2026";
}

function defaultState(patient: Patient): Saved {
  return {
    caseId: patient.caseId,
    selectedMeds: [],
    doses: {},
    extraMed: "",
    morning: patient.morning.map((x) => ({ ...x })),
    night: patient.night.map((x) => ({ ...x })),
    uses: Object.fromEntries(patient.usesNow.map((u) => [u.id, u.name])),
    callTime: patient.callLabel ?? "",
    under18: false,
    pregnant: false,
    doctorName: "Dr Reshma Ahuja",
    regNo: "",
    date: "2026-12-22",
    note: "",
    signature: "",
  };
}

function fileUrl(rel: string) {
  return `/api/dermat/file?p=${encodeURIComponent(rel)}&v=face2`;
}

export default function PatientPanel({ patient }: { patient: Patient }) {
  const [tab, setTab] = useState<Tab>("consult");

  useLayoutEffect(() => {
    return () => setTab("consult");
  }, []);
  const [state, setState] = useState<Saved>(() => defaultState(patient));
  const [savedNote, setSavedNote] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const raw = localStorage.getItem(storageKey(patient.id));
    if (!raw) return;
    try {
      setState({ ...defaultState(patient), ...JSON.parse(raw) });
    } catch {
      /* keep defaults */
    }
  }, [patient]);

  const currentCase = caseById(state.caseId);
  const gelOn = state.selectedMeds.some((id) => PRESCRIPTION_GEL_IDS.includes(id));

  const nightItems = useMemo(() => {
    if (patient.id !== "devanshi" || !gelOn) return state.night;
    return state.night.map((item) =>
      item.productId === "hydraveil"
        ? {
            productId: "barrier-plus" as ProductId,
            reason: "Only with a prescription gel, to offset dryness. Replaces Hydraveil at night.",
            selected: true,
          }
        : item,
    );
  }, [gelOn, patient.id, state.night]);

  const selectedProducts = useMemo(() => {
    const items = [...state.morning, ...nightItems].filter((x) => x.selected);
    const seen = new Set<string>();
    return items.filter((item) => {
      if (seen.has(item.productId)) return false;
      seen.add(item.productId);
      return true;
    });
  }, [nightItems, state.morning]);

  const cartHref = amazonCartUrl(selectedProducts.map((x) => PRODUCTS[x.productId].asin));

  function update(patch: Partial<Saved>) {
    setState((prev) => ({ ...prev, ...patch }));
  }

  function persist(next = state) {
    localStorage.setItem(storageKey(patient.id), JSON.stringify(next));
    setSavedNote("Saved on this iPad.");
  }

  function toggleMed(id: string) {
    setState((prev) => ({
      ...prev,
      selectedMeds: prev.selectedMeds.includes(id) ? prev.selectedMeds.filter((x) => x !== id) : [...prev.selectedMeds, id],
    }));
  }

  function toggleProduct(when: "morning" | "night", productId: ProductId) {
    setState((prev) => ({
      ...prev,
      [when]: prev[when].map((item) => (item.productId === productId ? { ...item, selected: !item.selected } : item)),
    }));
  }

  function downloadBlock() {
    if (!state.doctorName.trim() || !state.regNo.trim()) return "Add your name and registration number to download.";
    if (!state.signature) return "Sign the prescription to download.";
    for (const id of state.selectedMeds) {
      const med = medicineById(id);
      if (med?.needsDose && !state.doses[id]?.trim()) return `Add an exact dose for ${med.name}.`;
    }
    return "";
  }

  function downloadPdf() {
    const block = downloadBlock();
    if (block) {
      setSavedNote(block);
      return;
    }
    persist();
    window.print();
  }

  function pointer(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    drawing.current = true;
    const ctx = canvasRef.current?.getContext("2d");
    const p = pointer(e);
    if (!ctx || !p) return;
    ctx.strokeStyle = "#1f2a4d";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  }

  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    const p = pointer(e);
    if (!ctx || !p) return;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  function endDraw() {
    drawing.current = false;
    const canvas = canvasRef.current;
    if (canvas) update({ signature: canvas.toDataURL() });
  }

  const block = downloadBlock();

  return (
    <main className="dp-patient">
      <header className="dp-bar">
        <Link href="/dermat" className="dp-homebtn">
          <HomeIcon />
          Home
        </Link>
        <img src="/images/logo.png" alt="Crafted for You" className="dp-logo" />
        <div className="dp-tabs">
          <button className={tab === "consult" ? "on" : ""} onClick={() => setTab("consult")}>
            Consult
          </button>
          <button className={tab === "haut" ? "on" : ""} onClick={() => setTab("haut")}>
            Haut results
          </button>
        </div>
      </header>

      {tab === "consult" ? (
        <>
          <section className="dp-hero dp-block dp-block--hero">
            <img className="dp-face" src={fileUrl(patient.photo)} alt={patient.name} />
            <div>
              <h1>{patient.name}</h1>
              <p className="dp-meta">
                {patient.sex}, {patient.ageBand}, {patient.skinType}. Scanned {patient.scanned}.
              </p>
              <a className="dp-phone" href={`https://wa.me/${patient.phoneDigits}`} target="_blank" rel="noopener noreferrer">
                {patient.phone}
              </a>
              <a className="dp-wa" href={`https://wa.me/${patient.phoneDigits}`} target="_blank" rel="noopener noreferrer">
                WhatsApp chat
              </a>
              <div className="dp-scores">
                {patient.lowest.map((s) => (
                  <div key={s.label} className={`dp-score dp-score--${scoreTone(s.score)}`}>
                    <strong>{s.score}</strong>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
              <div className="dp-prompts">
                {patient.prompts.map((prompt) => (
                  <p key={prompt}>{prompt}</p>
                ))}
              </div>
              <label className="dp-call">
                Call time, India
                <input value={state.callTime} onChange={(e) => update({ callTime: e.target.value })} placeholder="No call time yet" />
              </label>
              <button className="dp-link" onClick={() => setTab("haut")}>
                All scores, out of 100
              </button>
            </div>
          </section>

          <section className="dp-block dp-block--profile">
            <h2>Profile</h2>
            <div className="dp-profile">
              <div className="dp-age">
                <span>Age</span>
                <strong>{patient.ageBand}</strong>
              </div>
              <div className="dp-flags">
                <label className={state.under18 ? "on" : ""}>
                  <input type="checkbox" checked={state.under18} onChange={(e) => update({ under18: e.target.checked })} />
                  Under 18
                </label>
                {patient.sex === "Female" ? (
                  <label className={state.pregnant ? "on" : ""}>
                    <input type="checkbox" checked={state.pregnant} onChange={(e) => update({ pregnant: e.target.checked })} />
                    Pregnant or breastfeeding
                  </label>
                ) : null}
              </div>
            </div>
            {state.under18 || state.pregnant ? (
              <p className="dp-warn">Under 18, pregnant or breastfeeding: no adapalene, tretinoin, triple cream, doxycycline, isotretinoin, spironolactone or tranexamic acid unless you decide for this person.</p>
            ) : null}
            <h3>Current routine</h3>
            {patient.usesNote ? <p className="dp-note">{patient.usesNote}</p> : null}
            <div className="dp-uses">
              {patient.usesNow.map((item) => (
                <label key={item.id}>
                  <span>
                    {item.label}
                    {item.status ? ` (${item.status})` : ""}
                  </span>
                  {item.image ? <img src={item.image} alt="" /> : null}
                  {item.detail ? <small>{item.detail}</small> : null}
                  <input
                    value={state.uses[item.id] ?? ""}
                    placeholder="Not mentioned yet"
                    onChange={(e) => update({ uses: { ...state.uses, [item.id]: e.target.value } })}
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="dp-rx dp-block dp-block--rx">
            <div className="dp-rx__head">
              <h2>Prescription</h2>
              <select value={state.caseId} onChange={(e) => update({ caseId: e.target.value as CaseId, selectedMeds: [] })}>
                {CASES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <ul className="dp-meds">
              {CASE_MEDICINES[state.caseId].map((id) => {
                const med = medicineById(id)!;
                const on = state.selectedMeds.includes(id);
                const first = currentCase.firstChoice === id;
                return (
                  <li key={id} className={on ? "on" : ""}>
                    <button type="button" onClick={() => toggleMed(id)} aria-pressed={on}>
                      <span className="dp-tick">{on ? "✓" : "+"}</span>
                      <span>
                        <strong>
                          {med.name} {med.strength}
                        </strong>
                        {first ? <em> Guide’s first choice</em> : null}
                        <small>{med.directions}</small>
                      </span>
                    </button>
                    {on && med.needsDose ? (
                      <input
                        value={state.doses[id] ?? ""}
                        placeholder={med.doseHint}
                        onChange={(e) => update({ doses: { ...state.doses, [id]: e.target.value } })}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <input
              className="dp-extra"
              value={state.extraMed}
              onChange={(e) => update({ extraMed: e.target.value })}
              placeholder="Add another medicine, strength and directions"
            />
            {state.under18 || state.pregnant ? (
              <p className="dp-warn">Under 18, pregnant or breastfeeding: no adapalene, tretinoin, triple cream, doxycycline, isotretinoin, spironolactone or tranexamic acid unless you decide for this person.</p>
            ) : null}
          </section>

          <section className="dp-block dp-block--products">
            <div className="dp-rx__head">
              <h2>Products</h2>
              <a className="dp-cart" href={cartHref} target="_blank" rel="noopener noreferrer">
                Add all to Amazon cart
              </a>
            </div>
            <div className="dp-routine">
              <RoutineColumn title="Morning" items={state.morning} onToggle={(id) => toggleProduct("morning", id)} />
              <RoutineColumn title="Night" items={nightItems} onToggle={(id) => toggleProduct("night", id)} locked={patient.id === "devanshi" && gelOn} />
            </div>
            {patient.notes.map((note) => (
              <p key={note} className="dp-note">
                {note}
              </p>
            ))}
          </section>

          <section className="dp-sheet dp-block dp-block--sheet">
            <h2>Prescription sheet</h2>
            <div className="dp-sheet__fields">
              <label>
                Doctor
                <input value={state.doctorName} onChange={(e) => update({ doctorName: e.target.value })} placeholder="Doctor name" />
              </label>
              <label>
                Registration number
                <input value={state.regNo} onChange={(e) => update({ regNo: e.target.value })} placeholder="Registration number" />
              </label>
              <label>
                Date
                <input type="date" value={state.date} onChange={(e) => update({ date: e.target.value })} />
              </label>
            </div>
            <label className="dp-sheet__note">
              Note to patient
              <textarea value={state.note} onChange={(e) => update({ note: e.target.value })} placeholder="Optional note" />
            </label>

            <article className="dp-paper" id="rx-print">
              <header>
                <strong>{state.doctorName || "Doctor name"}</strong>
                <span>Reg. no. {state.regNo || "________"}</span>
              </header>
              <div className="dp-paper__who">
                <p>
                  {patient.name}, {patient.sex.toLowerCase()}, {patient.ageBand}
                </p>
                <p>{todayLabel()}</p>
              </div>
              <p className="dp-paper__case">{currentCase.label}</p>
              <div className="dp-paper__rx">
                <p className="dp-rxmark">℞</p>
                {state.selectedMeds.length === 0 && !state.extraMed ? <p>No prescription medicine.</p> : null}
                <ul>
                  {state.selectedMeds.map((id) => {
                    const med = medicineById(id)!;
                    const dose = state.doses[id];
                    return (
                      <li key={id}>
                        <strong>
                          {med.name} {dose || med.strength}
                        </strong>
                        <span>{med.directions}</span>
                      </li>
                    );
                  })}
                  {state.extraMed ? <li>{state.extraMed}</li> : null}
                </ul>
              </div>
              <div className="dp-paper__cols">
                <div>
                  <strong>Morning</strong>
                  <ol>
                    {state.morning
                      .filter((x) => x.selected)
                      .map((item) => {
                        const product = PRODUCTS[item.productId];
                        return (
                          <li key={item.productId}>
                            <a href={amazonProductUrl(product.asin)}>{product.name}</a>
                            <span>{product.brand}</span>
                            <small>{amazonProductUrl(product.asin).replace("https://www.", "")}</small>
                          </li>
                        );
                      })}
                  </ol>
                </div>
                <div>
                  <strong>Night</strong>
                  <ol>
                    {nightItems
                      .filter((x) => x.selected)
                      .map((item) => {
                        const product = PRODUCTS[item.productId];
                        return (
                          <li key={`n-${item.productId}`}>
                            <a href={amazonProductUrl(product.asin)}>{product.name}</a>
                            <span>{product.brand}</span>
                            <small>{amazonProductUrl(product.asin).replace("https://www.", "")}</small>
                          </li>
                        );
                      })}
                  </ol>
                </div>
              </div>
              <a className="dp-paper__cart" href={cartHref}>
                Add all to Amazon cart
              </a>
              {state.note ? <p className="dp-paper__note">Note: {state.note}</p> : null}
              <div className="dp-sign">
                <span>Signature</span>
                {state.signature ? <img src={state.signature} alt="Signature" /> : <em>Not signed yet</em>}
              </div>
            </article>

            <p className="dp-signlabel">Sign in the box</p>
            <canvas
              ref={canvasRef}
              className="dp-canvas"
              width={640}
              height={140}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
            />

            <div className="dp-actions">
              <button className="dp-save" onClick={() => persist()}>
                Save
              </button>
              <button className="dp-download" onClick={downloadPdf} disabled={Boolean(block)}>
                Download PDF
              </button>
              {block ? <p className="dp-hint">{block}</p> : savedNote ? <p className="dp-hint">{savedNote}</p> : null}
            </div>
          </section>
        </>
      ) : (
        <section className="dp-haut dp-block dp-block--haut">
          <h1>{patient.name}: Haut results</h1>
          <p>{patient.hautIntro}</p>
          <div className="dp-haut__grid">
            {patient.scores.map((score) => (
              <article key={score.key}>
                <img src={fileUrl(`${patient.id}/haut/${score.key}.jpg`)} alt={`${score.label} marks`} />
                <h2>
                  <span className={`dp-score--${scoreTone(score.score)}`}>{score.score}</span> {score.label}
                </h2>
                <p>
                  {score.severity}. {score.note}
                </p>
              </article>
            ))}
          </div>
          {patient.noConcern ? <p>No concern found: {patient.noConcern}</p> : null}
        </section>
      )}
    </main>
  );
}

function RoutineColumn({
  title,
  items,
  onToggle,
  locked,
}: {
  title: string;
  items: RoutineItem[];
  onToggle: (id: ProductId) => void;
  locked?: boolean;
}) {
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => {
          const product = PRODUCTS[item.productId];
          return (
            <li key={`${title}-${item.productId}`}>
              <img src={product.image} alt="" />
              <div>
                <strong>{product.name}</strong>
                <span>{product.brand}</span>
                <p>{item.reason}</p>
                <a href={amazonProductUrl(product.asin)} target="_blank" rel="noopener noreferrer">
                  Amazon
                </a>
              </div>
              <button
                type="button"
                className={item.selected ? "on" : ""}
                onClick={() => onToggle(item.productId)}
                disabled={locked && item.productId === "barrier-plus"}
                aria-pressed={item.selected}
              >
                {item.selected ? "✓" : "+"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
