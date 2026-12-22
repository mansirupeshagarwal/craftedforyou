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
  defaultRxLine,
  medicineById,
  medicineProductWarnings,
  scoreTone,
  type RxLine,
  type CaseId,
  type Patient,
  type ProductId,
  type RoutineItem,
} from "@/lib/dermat/data";

type Tab = "consult" | "haut";

function readPregnant(value: unknown) {
  return value === true || value === "yes";
}

function safetyWarn(patient: Patient, minor: boolean, pregnant: boolean) {
  if (patient.sex === "Female") {
    if (!minor && !pregnant) return "";
    return "Under 18, pregnant or breastfeeding: no adapalene, tretinoin, triple cream, doxycycline, isotretinoin, spironolactone or tranexamic acid unless you decide for this person.";
  }
  if (!minor) return "";
  return "Under 18: no adapalene, tretinoin, triple cream, doxycycline, isotretinoin, spironolactone or tranexamic acid unless you decide for this person.";
}

function readAge(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const digits = String(value).replace(/\D/g, "").slice(0, 3);
  return digits;
}

function ageYears(value: string) {
  if (!value) return null;
  const years = Number(value);
  return Number.isInteger(years) && years > 0 && years < 120 ? years : null;
}

type Saved = {
  caseId: CaseId;
  selectedMeds: string[];
  doses: Record<string, string>;
  rx: Record<string, RxLine>;
  extraMed: string;
  extraRx: RxLine;
  morning: RoutineItem[];
  night: RoutineItem[];
  uses: Record<string, string>;
  callTime: string;
  age: string;
  under18: boolean;
  pregnant: boolean;
  allergies: string;
  currentMeds: string;
  consultNotes: string;
  doctorNotes: string;
  followUp: string;
  doctorName: string;
  regNo: string;
  date: string;
  note: string;
  signature: string;
};

const DOCTOR_KEY = "cfy-dermat-doctor";

type DoctorSave = {
  doctorName: string;
  regNo: string;
  signature: string;
};

function readDoctor(): Partial<DoctorSave> {
  try {
    return JSON.parse(localStorage.getItem(DOCTOR_KEY) || "{}") as Partial<DoctorSave>;
  } catch {
    return {};
  }
}

function writeDoctor(doctor: DoctorSave) {
  localStorage.setItem(DOCTOR_KEY, JSON.stringify(doctor));
}

function notesFromAnswers(answers: unknown) {
  if (!answers || typeof answers !== "object") return "";
  return Object.entries(answers as Record<string, { asked?: boolean; answer?: string }>)
    .map(([prompt, item]) => {
      const answer = typeof item?.answer === "string" ? item.answer.trim() : "";
      if (answer) return `${prompt} ${answer}`;
      return item?.asked ? prompt : "";
    })
    .filter(Boolean)
    .join("\n");
}

function mergeNotes(consult: string, doctor: string) {
  const a = consult.trim();
  const b = doctor.trim();
  if (!a) return doctor;
  if (!b) return consult;
  if (a === b || a.includes(b)) return consult;
  if (b.includes(a)) return doctor;
  return `${a}\n\n${b}`;
}

function statusRank(status?: string) {
  if (status === "Not OK") return 0;
  if (status === "OK") return 1;
  if (status === "Good") return 2;
  return 3;
}

function statusClass(status?: string) {
  if (status === "Not OK") return "dp-status dp-status--bad";
  if (status === "OK") return "dp-status dp-status--ok";
  if (status === "Good") return "dp-status dp-status--good";
  return "";
}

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
    rx: {},
    extraMed: "",
    extraRx: { dose: "", frequency: "", days: "" },
    morning: patient.morning.map((x) => ({ ...x })),
    night: patient.night.map((x) => ({ ...x })),
    uses: Object.fromEntries(patient.usesNow.map((u) => [u.id, u.name])),
    callTime: patient.callLabel ?? "",
    age: "",
    under18: false,
    pregnant: false,
    allergies: "",
    currentMeds: "",
    consultNotes: "",
    doctorNotes: "",
    followUp: "",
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
    const doctor = readDoctor();
    setState((prev) => ({
      ...prev,
      doctorName: doctor.doctorName || prev.doctorName,
      regNo: doctor.regNo || prev.regNo,
      signature: doctor.signature || prev.signature,
    }));
    return () => setTab("consult");
  }, []);
  const [state, setState] = useState<Saved>(() => defaultState(patient));
  const [savedNote, setSavedNote] = useState("");
  const [viewer, setViewer] = useState<{ src: string; alt: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [compareOpen, setCompareOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const scans = patient.scans?.length ? patient.scans : [{ label: patient.scanned, photo: patient.photo }];

  useEffect(() => {
    const doctor = readDoctor();
    const raw = localStorage.getItem(storageKey(patient.id));
    let next = defaultState(patient);
    if (raw) {
      try {
        const saved = JSON.parse(raw) as Partial<Saved> & { pregnant?: unknown; answers?: unknown };
        const { answers: _oldAnswers, ...rest } = saved;
        const age = readAge(saved.age);
        const years = ageYears(age);
        const merged = mergeNotes(
          typeof saved.consultNotes === "string" ? saved.consultNotes : notesFromAnswers(saved.answers),
          typeof saved.doctorNotes === "string" ? saved.doctorNotes : "",
        );
        next = {
          ...next,
          ...rest,
          age,
          under18: years !== null ? years < 18 : Boolean(saved.under18),
          pregnant: patient.sex === "Female" ? readPregnant(saved.pregnant) : false,
          consultNotes: merged,
          doctorNotes: merged,
          rx: { ...(saved.rx ?? {}) },
        };
        if (saved.doses) {
          for (const [id, dose] of Object.entries(saved.doses)) {
            next.rx[id] = { ...(next.rx[id] ?? defaultRxLine(id)), dose };
          }
        }
      } catch {
        /* keep defaults */
      }
    }
    setState({
      ...next,
      doctorName: doctor.doctorName || next.doctorName,
      regNo: doctor.regNo || next.regNo,
      signature: doctor.signature || next.signature,
    });
  }, [patient]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!state.signature) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.src = state.signature;
  }, [state.signature, tab]);

  const exactAge = ageYears(state.age);
  const minor = exactAge !== null ? exactAge < 18 : state.under18;
  const pregnant = patient.sex === "Female" && state.pregnant;
  const usesSorted = [...patient.usesNow].sort((a, b) => statusRank(a.status) - statusRank(b.status));
  const warn = safetyWarn(patient, minor, pregnant);
  const ageText = exactAge !== null ? String(exactAge) : "";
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

  const selectedProductIds = [...new Set([...state.morning, ...nightItems].filter((item) => item.selected).map((item) => item.productId))];
  const routineText = [
    ...patient.usesNow.map((item) => `${item.name} ${item.detail ?? ""} ${state.uses[item.id] ?? ""}`),
    state.currentMeds,
  ].join(" ");
  const comboWarnings = medicineProductWarnings(state.selectedMeds, selectedProductIds, routineText);
  const visibleNotes = patient.notes.filter((note) => !note.startsWith("Pause the salicylic"));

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

  function updateNotes(value: string) {
    update({ consultNotes: value, doctorNotes: value });
  }

  function persist(next = state) {
    localStorage.setItem(storageKey(patient.id), JSON.stringify(next));
    writeDoctor({ doctorName: next.doctorName, regNo: next.regNo, signature: next.signature });
    setSavedNote("Saved on this iPad.");
  }

  function toggleMed(id: string) {
    setState((prev) => {
      const on = prev.selectedMeds.includes(id);
      return {
        ...prev,
        selectedMeds: on ? prev.selectedMeds.filter((x) => x !== id) : [...prev.selectedMeds, id],
        rx: on || prev.rx[id] ? prev.rx : { ...prev.rx, [id]: defaultRxLine(id) },
      };
    });
  }

  function updateRx(id: string, patch: Partial<RxLine>) {
    setState((prev) => ({
      ...prev,
      rx: { ...prev.rx, [id]: { ...(prev.rx[id] ?? defaultRxLine(id)), ...patch } },
    }));
  }

  function rxLine(id: string) {
    return state.rx[id] ?? defaultRxLine(id);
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
      const line = rxLine(id);
      if (!line.dose.trim() || !line.frequency.trim() || !line.days.trim()) {
        return `Add dose, how often, and days for ${med?.name ?? "each medicine"}.`;
      }
    }
    if (state.extraMed.trim() && (!state.extraRx.dose.trim() || !state.extraRx.frequency.trim() || !state.extraRx.days.trim())) {
      return "Add dose, how often, and days for the extra medicine.";
    }
    return "";
  }

  function prescriptionText() {
    const lines = [
      `Prescription for ${patient.name}`,
      `${state.doctorName}, Reg. no. ${state.regNo}`,
      `Date: ${state.date}`,
      ageText ? `Age: ${ageText}` : "",
      state.allergies.trim() ? `Allergies: ${state.allergies.trim()}` : "",
      state.currentMeds.trim() ? `Current medicines: ${state.currentMeds.trim()}` : "",
      "",
      "Medicines:",
    ];
    if (state.selectedMeds.length === 0 && !state.extraMed.trim()) lines.push("No prescription medicine.");
    for (const id of state.selectedMeds) {
      const med = medicineById(id)!;
      const line = rxLine(id);
      lines.push(`- ${med.name} ${med.strength}`);
      lines.push(`  Dose: ${line.dose}`);
      lines.push(`  How often: ${line.frequency}`);
      lines.push(`  Days: ${line.days}`);
    }
    if (state.extraMed.trim()) {
      lines.push(`- ${state.extraMed.trim()}`);
      lines.push(`  Dose: ${state.extraRx.dose}`);
      lines.push(`  How often: ${state.extraRx.frequency}`);
      lines.push(`  Days: ${state.extraRx.days}`);
    }
    if (comboWarnings.length) {
      lines.push("", "Warnings:");
      for (const warning of comboWarnings) lines.push(`- ${warning}`);
    }
    lines.push("", "Morning:");
    for (const item of state.morning.filter((x) => x.selected)) {
      lines.push(`- ${PRODUCTS[item.productId].name}`);
    }
    lines.push("", "Night:");
    for (const item of nightItems.filter((x) => x.selected)) {
      lines.push(`- ${PRODUCTS[item.productId].name}`);
    }
    if (state.note.trim()) lines.push("", `Note: ${state.note.trim()}`);
    if (state.followUp) lines.push("", `Follow-up: ${state.followUp}`);
    return lines.filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");
  }

  function sendWhatsApp() {
    const reason = downloadBlock();
    if (reason) {
      setSavedNote(reason);
      return;
    }
    persist();
    const href = `https://wa.me/${patient.phoneDigits}?text=${encodeURIComponent(prescriptionText())}`;
    window.open(href, "_blank", "noopener,noreferrer");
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
    if (!canvas) return;
    const signature = canvas.toDataURL();
    update({ signature });
    writeDoctor({ doctorName: state.doctorName, regNo: state.regNo, signature });
  }

  const block = downloadBlock();

  return (
    <main className="dp-patient">
      <header className="dp-bar">
        <Link href="/dermat" className="dp-homelink">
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
          <section className="dp-block dp-block--hero">
            <div className="dp-inner dp-hero">
            <div className="dp-facewrap">
              <button type="button" className="dp-facebtn" onClick={() => { setZoom(1); setViewer({ src: fileUrl(patient.photo), alt: patient.name }); }}>
                <img className="dp-face" src={fileUrl(patient.photo)} alt={patient.name} />
              </button>
              <button type="button" className="dp-link" onClick={() => setCompareOpen(true)}>
                {scans.length > 1 ? "Compare old and new scans" : "Zoom photo"}
              </button>
            </div>
            <div>
              <h1>{patient.name}</h1>
              <p className="dp-meta">
                {patient.sex}
                {ageText ? `, ${ageText}` : ""}, {patient.skinType}. Scanned {patient.scanned}.
              </p>
              <a className="dp-phone" href={`https://wa.me/${patient.phoneDigits}`} target="_blank" rel="noopener noreferrer">
                {patient.phone}
              </a>
              <a className="dp-link" href={`https://wa.me/${patient.phoneDigits}`} target="_blank" rel="noopener noreferrer">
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
              <label className="dp-row">
                <span>Call time, India</span>
                <input value={state.callTime} onChange={(e) => update({ callTime: e.target.value })} placeholder="No call time yet" />
              </label>
              <button className="dp-link" onClick={() => setTab("haut")}>
                All scores, out of 100
              </button>
            </div>
            </div>
          </section>

          <section className="dp-block dp-block--profile">
            <div className="dp-inner">
            <h2>Profile</h2>
            <div className="dp-profile__top">
              <label className="dp-row dp-row--age">
                <span>Age</span>
                <input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={state.age}
                  placeholder="Ask"
                  aria-label="Exact age"
                  onChange={(e) => {
                    const age = readAge(e.target.value);
                    const years = ageYears(age);
                    update({ age, under18: years !== null ? years < 18 : state.under18 });
                  }}
                />
              </label>
              {patient.sex === "Female" ? (
                <label className="dp-preg">
                  <input
                    type="checkbox"
                    checked={pregnant}
                    onChange={(e) => update({ pregnant: e.target.checked })}
                  />
                  Pregnant or breastfeeding
                </label>
              ) : null}
            </div>
            {warn ? <p className="dp-warn">{warn}</p> : null}
            <div className="dp-history">
              <label className="dp-row">
                <span>Allergies</span>
                <textarea
                  value={state.allergies}
                  placeholder="Not mentioned yet"
                  rows={2}
                  onChange={(e) => update({ allergies: e.target.value })}
                />
              </label>
              <label className="dp-row">
                <span>Current medicines taken</span>
                <textarea
                  value={state.currentMeds}
                  placeholder="Not mentioned yet"
                  rows={2}
                  onChange={(e) => update({ currentMeds: e.target.value })}
                />
              </label>
            </div>
            <h3>Current routine</h3>
            {patient.usesNote ? <p className="dp-note">{patient.usesNote}</p> : null}
            <div className="dp-uses">
              {usesSorted.map((item) => (
                <label key={item.id} className="dp-row dp-row--routine">
                  <span className="dp-uses__label">
                    {item.image ? <img src={item.image} alt="" /> : null}
                    <span>
                      {item.label}
                      {item.status ? <em className={statusClass(item.status)}>{item.status}</em> : null}
                      {item.detail ? <small>{item.detail}</small> : null}
                    </span>
                  </span>
                  <input
                    value={state.uses[item.id] ?? ""}
                    placeholder="Not mentioned yet"
                    onChange={(e) => update({ uses: { ...state.uses, [item.id]: e.target.value } })}
                  />
                </label>
              ))}
            </div>
            </div>
          </section>

          <section className="dp-rx dp-block dp-block--rx">
            <div className="dp-inner">
            <div className="dp-rx__head dp-rx__head--case">
              <h2>Prescription</h2>
              <label className="dp-row dp-row--case">
                <select
                  aria-label="Case"
                  value={state.caseId}
                  onChange={(e) => update({ caseId: e.target.value as CaseId, selectedMeds: [] })}
                >
                  {CASES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <ul className="dp-meds">
              {CASE_MEDICINES[state.caseId].map((id) => {
                const med = medicineById(id)!;
                const on = state.selectedMeds.includes(id);
                const first = currentCase.firstChoice === id;
                return (
                  <li key={id} className={on ? "on" : ""}>
                    <label>
                      <span>
                        <strong>
                          {med.name} {med.strength}
                        </strong>
                        {first ? <em> Guide’s first choice</em> : null}
                        <small>{med.directions}</small>
                      </span>
                      <span className="dp-check">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleMed(id)}
                          aria-label={`${med.name} ${med.strength}`}
                        />
                      </span>
                    </label>
                    {on ? (
                      <div className="dp-rxline">
                        <label className="dp-row">
                          <span>Dose</span>
                          <input value={rxLine(id).dose} placeholder={med.doseHint || "Dose"} onChange={(e) => updateRx(id, { dose: e.target.value })} />
                        </label>
                        <label className="dp-row">
                          <span>How often</span>
                          <input value={rxLine(id).frequency} placeholder="How often" onChange={(e) => updateRx(id, { frequency: e.target.value })} />
                        </label>
                        <label className="dp-row">
                          <span>Days</span>
                          <input value={rxLine(id).days} placeholder="Days" inputMode="numeric" onChange={(e) => updateRx(id, { days: e.target.value })} />
                        </label>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <label className="dp-row">
              <span>Another medicine</span>
              <input
                className="dp-extra"
                value={state.extraMed}
                onChange={(e) => update({ extraMed: e.target.value })}
                placeholder="Strength and directions"
              />
            </label>
            {state.extraMed.trim() ? (
              <div className="dp-rxline">
                <label className="dp-row">
                  <span>Dose</span>
                  <input value={state.extraRx.dose} placeholder="Dose" onChange={(e) => update({ extraRx: { ...state.extraRx, dose: e.target.value } })} />
                </label>
                <label className="dp-row">
                  <span>How often</span>
                  <input value={state.extraRx.frequency} placeholder="How often" onChange={(e) => update({ extraRx: { ...state.extraRx, frequency: e.target.value } })} />
                </label>
                <label className="dp-row">
                  <span>Days</span>
                  <input value={state.extraRx.days} placeholder="Days" inputMode="numeric" onChange={(e) => update({ extraRx: { ...state.extraRx, days: e.target.value } })} />
                </label>
              </div>
            ) : null}
            {warn ? <p className="dp-warn">{warn}</p> : null}
            {comboWarnings.map((warning) => (
              <p key={warning} className="dp-warn dp-warn--box">
                {warning}
              </p>
            ))}
            </div>
          </section>

          <section className="dp-block dp-block--products">
            <div className="dp-inner">
            <div className="dp-rx__head">
              <h2>Products</h2>
              <a className="dp-textbtn" href={cartHref} target="_blank" rel="noopener noreferrer">
                Add all to Amazon cart
              </a>
            </div>
            <div className="dp-routine">
              <RoutineColumn title="Morning" items={state.morning} onToggle={(id) => toggleProduct("morning", id)} />
              <RoutineColumn title="Night" items={nightItems} onToggle={(id) => toggleProduct("night", id)} locked={patient.id === "devanshi" && gelOn} />
            </div>
            {comboWarnings.map((warning) => (
              <p key={`product-${warning}`} className="dp-warn dp-warn--box">
                {warning}
              </p>
            ))}
            {visibleNotes.map((note) => (
              <p key={note} className="dp-note">
                {note}
              </p>
            ))}
            </div>
          </section>

          <section className="dp-sheet dp-block dp-block--sheet">
            <div className="dp-inner">
            <h2>Prescription sheet</h2>
            <div className="dp-sheet__fields">
              <label className="dp-row">
                <span>Doctor</span>
                <input
                  value={state.doctorName}
                  onChange={(e) => {
                    update({ doctorName: e.target.value });
                    writeDoctor({ doctorName: e.target.value, regNo: state.regNo, signature: state.signature });
                  }}
                  placeholder="Doctor name"
                />
              </label>
              <label className="dp-row">
                <span>Registration number</span>
                <input
                  value={state.regNo}
                  onChange={(e) => {
                    update({ regNo: e.target.value });
                    writeDoctor({ doctorName: state.doctorName, regNo: e.target.value, signature: state.signature });
                  }}
                  placeholder="Registration number"
                />
              </label>
              <label className="dp-row">
                <span>Date</span>
                <input type="date" value={state.date} onChange={(e) => update({ date: e.target.value })} />
              </label>
            </div>
            <label className="dp-row dp-row--area">
              <span>Note to patient</span>
              <textarea value={state.note} onChange={(e) => update({ note: e.target.value })} placeholder="Optional note" />
            </label>
            <label className="dp-row">
              <span>Follow-up date</span>
              <input type="date" value={state.followUp} onChange={(e) => update({ followUp: e.target.value })} />
            </label>

            <article className="dp-paper" id="rx-print">
              <header>
                <strong>{state.doctorName || "Doctor name"}</strong>
                <span>Reg. no. {state.regNo || "________"}</span>
              </header>
              <div className="dp-paper__who">
                <p>
                  {patient.name}, {patient.sex.toLowerCase()}
                  {ageText ? `, ${ageText}` : ""}
                </p>
                <p>{todayLabel()}</p>
              </div>
              {state.allergies.trim() || state.currentMeds.trim() ? (
                <div className="dp-paper__history">
                  {state.allergies.trim() ? <p>Allergies: {state.allergies.trim()}</p> : null}
                  {state.currentMeds.trim() ? <p>Current medicines: {state.currentMeds.trim()}</p> : null}
                </div>
              ) : null}
              {comboWarnings.length ? (
                <div className="dp-paper__warn">
                  {comboWarnings.map((warning) => (
                    <p key={warning}>{warning}</p>
                  ))}
                </div>
              ) : null}
              <p className="dp-paper__case">{currentCase.label}</p>
              <div className="dp-paper__rx">
                <p className="dp-rxmark">℞</p>
                {state.selectedMeds.length === 0 && !state.extraMed ? <p>No prescription medicine.</p> : null}
                <ul>
                  {state.selectedMeds.map((id) => {
                    const med = medicineById(id)!;
                    const line = rxLine(id);
                    return (
                      <li key={id}>
                        <strong>
                          {med.name} {med.strength}
                        </strong>
                        <span>
                          Dose: {line.dose || "—"}. How often: {line.frequency || "—"}. Days: {line.days || "—"}.
                        </span>
                      </li>
                    );
                  })}
                  {state.extraMed ? (
                    <li>
                      {state.extraMed}
                      <span>
                        Dose: {state.extraRx.dose || "—"}. How often: {state.extraRx.frequency || "—"}. Days: {state.extraRx.days || "—"}.
                      </span>
                    </li>
                  ) : null}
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
              {state.followUp ? <p className="dp-paper__note">Follow-up: {state.followUp}</p> : null}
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
              <button className="dp-download" onClick={downloadPdf} disabled={Boolean(block)}>
                Download PDF
              </button>
              <button className="dp-textbtn" onClick={() => persist()}>
                Save
              </button>
              <button className="dp-textbtn" onClick={sendWhatsApp} disabled={Boolean(block)}>
                Send on WhatsApp
              </button>
              {block ? <p className="dp-hint">{block}</p> : savedNote ? <p className="dp-hint">{savedNote}</p> : null}
            </div>
            </div>
          </section>

          <section className="dp-block dp-block--notes">
            <div className="dp-inner">
              <h2>Notes</h2>
              <p className="dp-note">Stays off the patient sheet and WhatsApp.</p>
              <label className="dp-row dp-row--area">
                <span>Notes</span>
                <textarea
                  value={state.consultNotes}
                  onChange={(e) => updateNotes(e.target.value)}
                  placeholder="Notes from the call"
                />
              </label>
            </div>
          </section>
        </>
      ) : (
        <section className="dp-haut dp-block dp-block--haut">
          <div className="dp-inner">
          <h1>{patient.name}: Haut results</h1>
          <p>{patient.hautIntro}</p>
          <div className="dp-haut__grid">
            {patient.scores.map((score) => (
              <article key={score.key}>
                <button type="button" className="dp-facebtn" onClick={() => { setZoom(1); setViewer({ src: fileUrl(`${patient.id}/haut/${score.key}.jpg`), alt: `${score.label} marks` }); }}>
                  <img src={fileUrl(`${patient.id}/haut/${score.key}.jpg`)} alt={`${score.label} marks`} />
                </button>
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
          </div>
        </section>
      )}

      {compareOpen ? (
        <div className="dp-overlay" role="dialog" aria-label="Compare scans">
          <div className="dp-compare">
            <div className="dp-compare__head">
              <strong>{scans.length > 1 ? "Old and new scans" : "Scan photo"}</strong>
              <button type="button" onClick={() => setCompareOpen(false)}>
                Close
              </button>
            </div>
            <div className="dp-compare__grid">
              {scans.map((scan) => (
                <figure key={scan.photo}>
                  <button type="button" className="dp-facebtn" onClick={() => { setZoom(1); setViewer({ src: fileUrl(scan.photo), alt: scan.label }); }}>
                    <img src={fileUrl(scan.photo)} alt={scan.label} />
                  </button>
                  <figcaption>{scan.label}</figcaption>
                </figure>
              ))}
            </div>
            {scans.length > 1 ? null : <p>No earlier scan for this patient. Tap the photo to zoom.</p>}
          </div>
        </div>
      ) : null}

      {viewer ? (
        <div className="dp-overlay" role="dialog" aria-label="Zoom photo">
          <div className="dp-zoom">
            <div className="dp-compare__head">
              <strong>{viewer.alt}</strong>
              <div>
                <button type="button" onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>
                  Zoom out
                </button>
                <button type="button" onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>
                  Zoom in
                </button>
                <button type="button" onClick={() => setViewer(null)}>
                  Close
                </button>
              </div>
            </div>
            <div className="dp-zoom__stage">
              <img src={viewer.src} alt={viewer.alt} style={{ transform: `scale(${zoom})` }} />
            </div>
          </div>
        </div>
      ) : null}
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
              <label className="dp-check">
                <input
                  type="checkbox"
                  checked={item.selected}
                  disabled={locked && item.productId === "barrier-plus"}
                  aria-label={`${item.selected ? "Remove" : "Add"} ${product.name}`}
                  onChange={() => onToggle(item.productId)}
                />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
