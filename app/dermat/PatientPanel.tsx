"use client";

import { sheetDate } from "@/lib/dermat/sheet-date";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HomeIcon } from "@/components/Icons";
import {
  CASE_MEDICINES,
  CASES,
  PRESCRIPTION_GEL_IDS,
  PRODUCTS,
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
  type UseNow,
} from "@/lib/dermat/data";
import { intakeLooksFilled, intakeWhatsAppUrl, parseIntake, type IntakeAnswers } from "@/lib/dermat/intake-text";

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

type ExtraUseItem = {
  id: string;
  label: string;
  name: string;
  image: string;
};

type CustomRxItem = {
  id: string;
  name: string;
  when: string;
  duration: string;
  instructions: string;
  image: string;
};

type Saved = {
  caseId: CaseId;
  selectedMeds: string[];
  doses: Record<string, string>;
  rx: Record<string, RxLine>;
  extraMed: string;
  extraRx: RxLine;
  rxPhoto: string;
  generalInstructions: string;
  rxItems: CustomRxItem[];
  morning: RoutineItem[];
  night: RoutineItem[];
  uses: Record<string, string>;
  useImages: Record<string, string>;
  extraUses: ExtraUseItem[];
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
  /** true: flagged not confirmed. false: someone confirmed it. Missing: never asked. */
  notConfirmed: Record<string, boolean>;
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

function savedAtKey(id: string) {
  return `cfy-dermat-${id}-savedAt`;
}

function readSavedAt(id: string) {
  const value = Number(localStorage.getItem(savedAtKey(id)) || "0");
  return Number.isFinite(value) ? value : 0;
}

function hydrateSaved(patient: Patient, saved: Partial<Saved> & { pregnant?: unknown; answers?: unknown }, doctor: Partial<DoctorSave>): Saved {
  const next = defaultState(patient);
  const { answers: _oldAnswers, savedAt: _savedAt, ...rest } = saved as Partial<Saved> & {
    pregnant?: unknown;
    answers?: unknown;
    savedAt?: unknown;
  };
  const age = readAge(saved.age);
  const years = ageYears(age);
  const merged = mergeNotes(
    typeof saved.consultNotes === "string" ? saved.consultNotes : notesFromAnswers(saved.answers),
    typeof saved.doctorNotes === "string" ? saved.doctorNotes : "",
  );
  const hydrated = {
    ...next,
    ...rest,
    age,
    under18: years !== null ? years < 18 : Boolean(saved.under18),
    pregnant: patient.sex === "Female" ? readPregnant(saved.pregnant) : false,
    consultNotes: merged,
    doctorNotes: merged,
    rx: { ...(saved.rx ?? {}) },
    uses: { ...next.uses, ...(saved.uses ?? {}) },
    useImages: { ...(saved.useImages ?? {}) },
    extraUses: Array.isArray(saved.extraUses) ? saved.extraUses : [],
    rxItems: Array.isArray(saved.rxItems) ? saved.rxItems : [],
    rxPhoto: typeof saved.rxPhoto === "string" ? saved.rxPhoto : "",
    generalInstructions: typeof saved.generalInstructions === "string" ? saved.generalInstructions : "",
    notConfirmed: { ...(saved.notConfirmed ?? {}) },
    doctorName: doctor.doctorName || rest.doctorName || next.doctorName,
    regNo: doctor.regNo || rest.regNo || next.regNo,
    signature: doctor.signature || rest.signature || next.signature,
  };
  if (saved.doses) {
    for (const [id, dose] of Object.entries(saved.doses)) {
      hydrated.rx[id] = { ...(hydrated.rx[id] ?? defaultRxLine(id)), dose };
    }
  }
  return hydrated;
}

function defaultState(patient: Patient): Saved {
  return {
    caseId: patient.caseId,
    selectedMeds: [],
    doses: {},
    rx: {},
    extraMed: "",
    extraRx: { dose: "", frequency: "", days: "" },
    rxPhoto: "",
    generalInstructions: "",
    rxItems: [],
    morning: patient.morning.map((x) => ({ ...x })),
    night: patient.night.map((x) => ({ ...x })),
    uses: Object.fromEntries(patient.usesNow.map((u) => [u.id, u.name])),
    useImages: {},
    extraUses: [],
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
    notConfirmed: {},
  };
}

function historyText(value: string, flagged: boolean) {
  const text = value.trim();
  if (!flagged) return text;
  return text ? `${text} (not confirmed)` : "Not confirmed";
}

function NotConfirmed({ show, onConfirm }: { show?: boolean; onConfirm: () => void }) {
  if (!show) return null;
  return (
    <span className="dp-unconfirmed">
      Not confirmed
      <button type="button" onClick={onConfirm}>
        Mark confirmed
      </button>
    </span>
  );
}

const WHEN_USED = { morning: "Morning", night: "Night", both: "Morning and night" };

/** For the doctor only. Must stay outside the #rx-print sheet and sheetImageBlob. */
function ProductRating({ item }: { item: UseNow }) {
  if (typeof item.rating !== "number" && typeof item.recommendReplace !== "boolean" && !item.ratingReason) return null;
  return (
    <div className="dp-rating">
      <strong>{item.ratedBy === "Doctor" ? "Doctor's rating" : "Claude's rating, for the doctor to check"}</strong>
      <p>
        {typeof item.rating === "number" ? <b>{item.rating} out of 5 (5 is best)</b> : null}
        {typeof item.recommendReplace === "boolean" ? <span>{item.recommendReplace ? "Suggests replacing" : "Suggests keeping"}</span> : null}
      </p>
      {item.ratingReason ? <p>{item.ratingReason}</p> : null}
    </div>
  );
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
  const [intakeNote, setIntakeNote] = useState("");
  const [intakePaste, setIntakePaste] = useState("");
  const [intakeBusy, setIntakeBusy] = useState(false);
  const [intakeFollowUp, setIntakeFollowUp] = useState("");
  const [intakePregnantKnown, setIntakePregnantKnown] = useState<boolean | undefined>(undefined);
  const [viewer, setViewer] = useState<{ src: string; alt: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [compareOpen, setCompareOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const stateRef = useRef(state);
  const savedAtRef = useRef(0);
  const dirtyRef = useRef(false);
  const skipSaveRef = useRef(true);
  const readyRef = useRef(false);
  const retryTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);
  const scans = patient.scans?.length ? patient.scans : patient.photo ? [{ label: patient.scanned, photo: patient.photo }] : [];
  stateRef.current = state;

  function applySaved(next: Saved, savedAt: number) {
    skipSaveRef.current = true;
    dirtyRef.current = false;
    savedAtRef.current = savedAt;
    setState(next);
    localStorage.setItem(storageKey(patient.id), JSON.stringify(next));
    localStorage.setItem(savedAtKey(patient.id), String(savedAt));
    writeDoctor({ doctorName: next.doctorName, regNo: next.regNo, signature: next.signature });
  }

  function localSaved() {
    const doctor = readDoctor();
    const raw = localStorage.getItem(storageKey(patient.id));
    if (!raw) return { state: hydrateSaved(patient, {}, doctor), savedAt: 0, hadLocal: false };
    try {
      const saved = JSON.parse(raw) as Partial<Saved> & { pregnant?: unknown; answers?: unknown };
      return { state: hydrateSaved(patient, saved, doctor), savedAt: readSavedAt(patient.id), hadLocal: true };
    } catch {
      return { state: hydrateSaved(patient, {}, doctor), savedAt: 0, hadLocal: false };
    }
  }

  async function pullRemote(quiet = false) {
    const res = await fetch(`/api/dermat/consult?id=${encodeURIComponent(patient.id)}`, { cache: "no-store" });
    if (!res.ok) {
      if (!quiet) setSavedNote("Could not load the saved consult.");
      return null;
    }
    return (await res.json()) as { savedAt: number; consult: Partial<Saved> | null; doctor: Partial<DoctorSave> };
  }

  useEffect(() => {
    let cancelled = false;
    readyRef.current = false;
    skipSaveRef.current = true;
    const local = localSaved();
    applySaved(local.state, local.savedAt);

    (async () => {
      const remote = await pullRemote();
      if (cancelled) return;
      if (remote?.consult && remote.savedAt >= local.savedAt) {
        applySaved(hydrateSaved(patient, remote.consult, remote.doctor ?? {}), remote.savedAt);
      } else if (local.hadLocal && (!remote?.consult || local.savedAt > (remote?.savedAt ?? 0))) {
        readyRef.current = true;
        skipSaveRef.current = false;
        dirtyRef.current = true;
        await persist(local.state);
        return;
      }
      readyRef.current = true;
    })();

    const poll = window.setInterval(() => {
      if (!readyRef.current || dirtyRef.current || document.visibilityState !== "visible") return;
      pullRemote(true).then((remote) => {
        if (!remote?.consult || dirtyRef.current) return;
        if (remote.savedAt > savedAtRef.current) {
          applySaved(hydrateSaved(patient, remote.consult, remote.doctor ?? {}), remote.savedAt);
          setSavedNote("Updated from another device.");
        }
      });
    }, 4000);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        // Tab/app was backgrounded: flush the pending autosave now instead of waiting out the debounce.
        if (readyRef.current && dirtyRef.current) void persist(stateRef.current);
        return;
      }
      if (readyRef.current && !dirtyRef.current) {
        pullRemote(true).then((remote) => {
          if (!remote?.consult || dirtyRef.current) return;
          if (remote.savedAt > savedAtRef.current) {
            applySaved(hydrateSaved(patient, remote.consult, remote.doctor ?? {}), remote.savedAt);
            setSavedNote("Updated from another device.");
          }
        });
      }
    };
    const onPageHide = () => {
      if (readyRef.current && dirtyRef.current) void persist(stateRef.current, true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, [patient]);

  useEffect(() => {
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }
    if (!readyRef.current) return;
    dirtyRef.current = true;
    retryCountRef.current = 0;
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setSavedNote("Saving…");
    // Save to this device immediately, so a closed tab never loses the last edit.
    localStorage.setItem(storageKey(patient.id), JSON.stringify(state));
    const timer = window.setTimeout(() => {
      persist();
    }, 800);
    return () => window.clearTimeout(timer);
  }, [state]);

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
  const flags = state.notConfirmed;
  const unconfirmed = [
    flags.age ? "age" : "",
    patient.sex === "Female" && flags.pregnant ? "pregnancy or breastfeeding" : "",
    flags.allergies ? "allergies" : "",
    flags.currentMeds ? "current medicines" : "",
    flags.routine ? "current routine" : "",
  ].filter(Boolean);
  const allergiesText = historyText(state.allergies, flags.allergies === true);
  const medsText = historyText(state.currentMeds, flags.currentMeds === true);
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
  // The date depends on the clock, so it is only filled in once the page is in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const comboWarnings = medicineProductWarnings(state.selectedMeds, selectedProductIds, routineText);
  const visibleNotes = patient.notes.filter((note) => !note.startsWith("Pause the salicylic"));

  function update(patch: Partial<Saved>) {
    setState((prev) => ({ ...prev, ...patch }));
  }

  /** Saves an intake answer and clears its "not confirmed" flag. */
  function answer(key: string, patch: Partial<Saved> = {}) {
    setState((prev) => ({ ...prev, ...patch, notConfirmed: { ...prev.notConfirmed, [key]: false } }));
  }

  function updateNotes(value: string) {
    update({ consultNotes: value, doctorNotes: value });
  }

  async function uploadPhoto(file: File, kind: "rx" | "product" | "current") {
    setSavedNote("Uploading photo…");
    const form = new FormData();
    form.append("image", file);
    form.append("kind", kind);
    const res = await fetch(`/api/dermat/patients/${encodeURIComponent(patient.id)}/upload`, {
      method: "POST",
      body: form,
    });
    const body = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (!res.ok || !body?.url) {
      setSavedNote(body?.error || "Could not upload photo.");
      return null;
    }
    return body.url;
  }

  function addExtraUse() {
    const id = `u-${Date.now().toString(36)}`;
    update({ extraUses: [...state.extraUses, { id, label: "Serum", name: "", image: "" }] });
  }

  function updateExtraUse(id: string, patch: Partial<ExtraUseItem>) {
    update({ extraUses: state.extraUses.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }

  function removeExtraUse(id: string) {
    update({ extraUses: state.extraUses.filter((item) => item.id !== id) });
  }

  function addRxItem() {
    const id = `rx-${Date.now().toString(36)}`;
    update({ rxItems: [...state.rxItems, { id, name: "", when: "Morning and night", duration: "1 month", instructions: "", image: "" }] });
  }

  function updateRxItem(id: string, patch: Partial<CustomRxItem>) {
    update({ rxItems: state.rxItems.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }

  function removeRxItem(id: string) {
    update({ rxItems: state.rxItems.filter((item) => item.id !== id) });
  }

  function applyIntake(answers: IntakeAnswers) {
    const next = { ...stateRef.current };
    const confirmed: Record<string, boolean> = {};
    if (answers.age) {
      if (answers.age !== next.age) confirmed.age = false;
      next.age = answers.age;
      next.under18 = Number(answers.age) < 18;
    }
    if (patient.sex === "Female" && answers.pregnant !== undefined) {
      next.pregnant = answers.pregnant;
      confirmed.pregnant = false;
      setIntakePregnantKnown(answers.pregnant);
    }
    // The chat reader echoes fields the panel already had, so only a changed value counts as an answer.
    if (answers.allergies) {
      if (answers.allergies !== next.allergies) confirmed.allergies = false;
      next.allergies = answers.allergies;
    }
    if (answers.currentMeds) {
      if (answers.currentMeds !== next.currentMeds) confirmed.currentMeds = false;
      next.currentMeds = answers.currentMeds;
    }
    if (answers.uses) {
      for (const [id, value] of Object.entries(answers.uses)) {
        if (value !== next.uses[id]) confirmed[`use:${id}`] = false;
      }
      next.uses = { ...next.uses, ...answers.uses };
    }
    next.notConfirmed = { ...next.notConfirmed, ...confirmed };
    update(next);
    void persist(next);
  }

  async function fillFromReply() {
    const chat = intakePaste.trim();
    if (!chat) {
      setIntakeNote("Paste the WhatsApp chat first.");
      return;
    }
    setIntakeBusy(true);
    setIntakeFollowUp("");
    try {
      const res = await fetch("/api/dermat/intake-helper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: patient.id,
          chat,
          known: {
            age: stateRef.current.age,
            pregnant: intakePregnantKnown,
            allergies: stateRef.current.allergies,
            currentMeds: stateRef.current.currentMeds,
            uses: stateRef.current.uses,
          },
        }),
      });
      const body = (await res.json().catch(() => null)) as {
        answers?: IntakeAnswers;
        followUp?: string;
        notice?: string;
        error?: string;
      } | null;
      if (res.ok && body?.answers && (intakeLooksFilled(body.answers) || body.followUp)) {
        if (intakeLooksFilled(body.answers)) applyIntake(body.answers);
        if (body.followUp) {
          setIntakeFollowUp(body.followUp);
          setIntakeNote(body.notice || "Filled what was in the chat. Send the follow-up for the rest.");
        } else {
          setIntakeNote(body.notice || "Filled from the WhatsApp chat.");
        }
        return;
      }
      if (body?.error) {
        setIntakeNote(body.error);
        return;
      }
    } catch {
      // Fall through to the local numbered parser.
    } finally {
      setIntakeBusy(false);
    }
    const answers = parseIntake(chat, patient);
    if (!intakeLooksFilled(answers)) {
      setIntakeNote("Could not read that chat. Paste the patient's reply.");
      return;
    }
    applyIntake(answers);
    setIntakeNote("Filled from the WhatsApp reply.");
  }

  function scheduleRetry(next: Saved) {
    if (retryCountRef.current >= 5) return;
    retryCountRef.current += 1;
    if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      if (JSON.stringify(stateRef.current) === JSON.stringify(next)) void persist(next);
    }, 3000);
  }

  async function persist(next = stateRef.current, keepalive = false) {
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    localStorage.setItem(storageKey(patient.id), JSON.stringify(next));
    writeDoctor({ doctorName: next.doctorName, regNo: next.regNo, signature: next.signature });
    setSavedNote("Saving…");
    let res: Response;
    try {
      res = await fetch("/api/dermat/consult", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        keepalive,
        body: JSON.stringify({
          id: patient.id,
          consult: next,
          doctor: { doctorName: next.doctorName, regNo: next.regNo, signature: next.signature },
          baseSavedAt: savedAtRef.current,
        }),
      });
    } catch {
      setSavedNote("Could not save. Retrying…");
      scheduleRetry(next);
      return;
    }
    const body = (await res.json().catch(() => null)) as {
      savedAt?: number;
      consult?: Partial<Saved> | null;
      doctor?: Partial<DoctorSave> | null;
      error?: string;
    } | null;
    if (res.status === 409 && body?.consult) {
      if (JSON.stringify(stateRef.current) !== JSON.stringify(next)) {
        setSavedNote("Someone else saved. Reload to see their changes.");
        return;
      }
      applySaved(hydrateSaved(patient, body.consult, body.doctor ?? {}), body.savedAt ?? 0);
      setSavedNote("Updated from another device.");
      return;
    }
    if (!res.ok || !body?.savedAt) {
      setSavedNote("Could not save. Retrying…");
      scheduleRetry(next);
      return;
    }
    savedAtRef.current = body.savedAt;
    localStorage.setItem(savedAtKey(patient.id), String(body.savedAt));
    retryCountRef.current = 0;
    if (JSON.stringify(stateRef.current) === JSON.stringify(next)) {
      dirtyRef.current = false;
      setSavedNote("Saved.");
    } else {
      setSavedNote("Saving…");
    }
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

  function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth) line = next;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  async function sheetImageBlob() {
    const canvas = document.createElement("canvas");
    const width = 900;
    const pad = 48;
    const max = width - pad * 2;
    canvas.width = width;
    canvas.height = 1800;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not draw the sheet");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#1f2a4d";
    let y = pad;

    const write = (text: string, size: number, weight = "500", color = "#1f2a4d") => {
      ctx.font = `${weight} ${size}px Montserrat, sans-serif`;
      ctx.fillStyle = color;
      for (const line of wrapText(ctx, text, max)) {
        ctx.fillText(line, pad, y);
        y += size + 8;
      }
    };

    write(state.doctorName, 28, "700");
    write(`Reg. no. ${state.regNo}`, 18, "500", "#5b5870");
    y += 8;
    write(`${patient.name}, ${patient.sex.toLowerCase()}${ageText ? `, ${ageText}` : ""}`, 20, "600");
    write(sheetDate(state.callTime), 18, "500", "#5b5870");
    if (allergiesText) write(`Allergies: ${allergiesText}`, 18);
    if (medsText) write(`Current medicines: ${medsText}`, 18);
    for (const warning of comboWarnings) write(warning, 18, "600", "#8f1d1d");
    y += 8;
    write(currentCase.label, 20, "700");
    write("Prescription", 18, "700");
    if (state.generalInstructions.trim()) write(`General instructions: ${state.generalInstructions.trim()}`, 17);
    const activeRxItems = state.rxItems.filter((item) => item.name.trim());
    if (state.selectedMeds.length === 0 && activeRxItems.length === 0 && !state.extraMed.trim()) write("No prescription medicine.", 18);
    for (const item of activeRxItems) {
      write(item.name.trim(), 18, "700");
      const detail = [item.when, item.duration, item.instructions].map((s) => s.trim()).filter(Boolean).join(" · ");
      if (detail) write(detail, 16, "500", "#5b5870");
    }
    for (const id of state.selectedMeds) {
      const med = medicineById(id)!;
      const line = rxLine(id);
      write(`${med.name} ${med.strength}`, 18, "700");
      write(`Dose: ${line.dose}. How often: ${line.frequency}. Days: ${line.days}.`, 16, "500", "#5b5870");
    }
    if (state.extraMed.trim()) {
      write(state.extraMed.trim(), 18, "700");
      write(`Dose: ${state.extraRx.dose}. How often: ${state.extraRx.frequency}. Days: ${state.extraRx.days}.`, 16, "500", "#5b5870");
    }
    y += 8;
    write("Morning", 18, "700");
    for (const item of state.morning.filter((x) => x.selected)) {
      const product = PRODUCTS[item.productId];
      write(`${product.name}, ${product.brand}`, 17);
    }
    y += 6;
    write("Night", 18, "700");
    for (const item of nightItems.filter((x) => x.selected)) {
      const product = PRODUCTS[item.productId];
      write(`${product.name}, ${product.brand}`, 17);
    }
    if (state.note.trim()) write(`Note: ${state.note.trim()}`, 17);
    if (state.followUp) write(`Follow-up: ${state.followUp}`, 17);
    y += 12;
    write("Signature", 16, "600", "#5b5870");
    if (state.signature) {
      const image = new Image();
      image.src = state.signature;
      await image.decode();
      const signHeight = 90;
      const signWidth = Math.min(320, (image.width / image.height) * signHeight);
      ctx.drawImage(image, pad, y, signWidth, signHeight);
      y += signHeight + 16;
    }

    const cropped = document.createElement("canvas");
    cropped.width = width;
    cropped.height = Math.max(y + pad, 400);
    const crop = cropped.getContext("2d");
    if (!crop) throw new Error("Could not draw the sheet");
    crop.fillStyle = "#ffffff";
    crop.fillRect(0, 0, cropped.width, cropped.height);
    crop.drawImage(canvas, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      cropped.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not make the sheet"))), "image/png");
    });
  }

  async function sendWhatsApp() {
    const reason = downloadBlock();
    if (reason) {
      setSavedNote(reason.replace("download", "send"));
      return;
    }
    void persist();
    setSavedNote("Preparing the sheet…");
    try {
      const blob = await sheetImageBlob();
      const file = new File([blob], `${patient.shortName}-prescription.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Prescription for ${patient.name}`,
          text: `Prescription sheet for ${patient.name}`,
        });
        setSavedNote("Choose WhatsApp to send the sheet.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
      window.open(`https://wa.me/${patient.phoneDigits}`, "_blank", "noopener,noreferrer");
      setSavedNote("Sheet downloaded. Attach it in the WhatsApp chat.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setSavedNote("");
        return;
      }
      setSavedNote("Could not prepare the sheet.");
    }
  }

  function downloadPdf() {
    const block = downloadBlock();
    if (block) {
      setSavedNote(block);
      return;
    }
    void persist();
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
        <img src="/images/unfilter-you-logo.png" alt="Unfilter You" className="dp-logo" />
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
        <nav className="dp-jumpnav" aria-label="Patient sections">
          <a href="#dp-profile">Profile</a>
          <a href="#dp-rx">Prescription</a>
          <a href="#dp-products">Products</a>
          <a href="#dp-sheet">Sheet</a>
          <a href="#dp-notes">Notes</a>
        </nav>
      ) : null}

      {tab === "consult" ? (
        <>
          <section className="dp-block dp-block--hero">
            <div className="dp-inner dp-hero">
            <div className="dp-facewrap">
              {patient.photo ? (
                <>
                  <button type="button" className="dp-facebtn" onClick={() => { setZoom(1); setViewer({ src: fileUrl(patient.photo), alt: patient.name }); }}>
                    <img className="dp-face" src={fileUrl(patient.photo)} alt={patient.name} />
                  </button>
                  <button type="button" className="dp-link" onClick={() => setCompareOpen(true)}>
                    {scans.length > 1 ? "Compare old and new scans" : "Zoom photo"}
                  </button>
                </>
              ) : (
                <p className="dp-note">No scan photo yet.</p>
              )}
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

          <section id="dp-profile" className="dp-block dp-block--profile">
            <div className="dp-inner">
            <div className="dp-profile__head">
              <h2>Profile</h2>
              <a
                className="dp-askbtn"
                href={intakeWhatsAppUrl(patient)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ask details
              </a>
            </div>
            <label className="dp-row dp-row--area dp-paste">
              <span>Paste WhatsApp chat</span>
              <textarea
                value={intakePaste}
                onChange={(e) => setIntakePaste(e.target.value)}
                placeholder="Paste the patient's reply here"
                rows={5}
              />
            </label>
            <button type="button" className="dp-textbtn" onClick={() => void fillFromReply()} disabled={intakeBusy}>
              {intakeBusy ? "Reading chat…" : "Fill panel from chat"}
            </button>
            {intakeNote ? <p className="dp-hint">{intakeNote}</p> : null}
            {intakeFollowUp ? (
              <div className="dp-follow">
                <label className="dp-row dp-row--area">
                  <span>Next WhatsApp message</span>
                  <textarea value={intakeFollowUp} readOnly rows={3} />
                </label>
                <div className="dp-follow__actions">
                  <button
                    type="button"
                    className="dp-textbtn"
                    onClick={() => {
                      void navigator.clipboard.writeText(intakeFollowUp);
                      setIntakeNote("Follow-up copied. Paste it into WhatsApp.");
                    }}
                  >
                    Copy follow-up
                  </button>
                  <a
                    className="dp-askbtn"
                    href={intakeWhatsAppUrl(patient, intakeFollowUp)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Send follow-up
                  </a>
                </div>
              </div>
            ) : null}
            <div className="dp-profile__top">
              <label className="dp-row dp-row--age">
                <span>Age</span>
                <NotConfirmed show={flags.age} onConfirm={() => answer("age")} />
                <input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={state.age}
                  placeholder="Ask"
                  aria-label="Exact age"
                  onChange={(e) => {
                    const age = readAge(e.target.value);
                    const years = ageYears(age);
                    answer("age", { age, under18: years !== null ? years < 18 : state.under18 });
                  }}
                />
              </label>
              {patient.sex === "Female" ? (
                <label className="dp-preg">
                  <input
                    type="checkbox"
                    checked={pregnant}
                    onChange={(e) => answer("pregnant", { pregnant: e.target.checked })}
                  />
                  Pregnant or breastfeeding
                  <NotConfirmed show={flags.pregnant} onConfirm={() => answer("pregnant")} />
                </label>
              ) : null}
            </div>
            {warn ? <p className="dp-warn">{warn}</p> : null}
            <div className="dp-history">
              <label className="dp-row">
                <span>Allergies</span>
                <NotConfirmed show={flags.allergies} onConfirm={() => answer("allergies")} />
                <textarea
                  value={state.allergies}
                  placeholder="Not mentioned yet"
                  rows={2}
                  onChange={(e) => answer("allergies", { allergies: e.target.value })}
                />
              </label>
              <label className="dp-row">
                <span>Current medicines taken</span>
                <NotConfirmed show={flags.currentMeds} onConfirm={() => answer("currentMeds")} />
                <textarea
                  value={state.currentMeds}
                  placeholder="Not mentioned yet"
                  rows={2}
                  onChange={(e) => answer("currentMeds", { currentMeds: e.target.value })}
                />
              </label>
            </div>
            <h3>Current routine</h3>
            <NotConfirmed show={flags.routine} onConfirm={() => answer("routine")} />
            {patient.usesNote ? <p className="dp-note">{patient.usesNote}</p> : null}
            <div className="dp-uses">
              {usesSorted.map((item) => {
                const imgSrc = state.useImages[item.id] || item.image;
                return (
                  <div key={item.id} className="dp-usecard">
                    <label className="dp-row dp-row--routine">
                      <span className="dp-uses__label">
                        {imgSrc ? (
                          <button
                            type="button"
                            className="dp-thumbbtn"
                            onClick={(e) => {
                              e.preventDefault();
                              setZoom(1);
                              setViewer({ src: imgSrc, alt: state.uses[item.id] || item.label });
                            }}
                          >
                            <img src={imgSrc} alt="" />
                          </button>
                        ) : null}
                        <span>
                          {item.label}
                          {item.status ? <em className={statusClass(item.status)}>{item.status}</em> : null}
                          {item.whenUsed ? <small>{WHEN_USED[item.whenUsed]}</small> : null}
                          {item.purpose ? <small>For: {item.purpose}</small> : null}
                          {item.detail ? <small>{item.detail}</small> : null}
                        </span>
                      </span>
                      <input
                        value={state.uses[item.id] ?? ""}
                        placeholder="Not mentioned yet"
                        onChange={(e) => answer(`use:${item.id}`, { uses: { ...state.uses, [item.id]: e.target.value } })}
                      />
                    </label>
                    <div className="dp-cardbar">
                      <label className="dp-uploadbtn">
                        {imgSrc ? "Change photo" : "Add photo"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            const url = await uploadPhoto(file, "current");
                            if (url) update({ useImages: { ...state.useImages, [item.id]: url } });
                          }}
                        />
                      </label>
                      <NotConfirmed show={flags[`use:${item.id}`]} onConfirm={() => answer(`use:${item.id}`)} />
                    </div>
                    <ProductRating item={item} />
                  </div>
                );
              })}
              {state.extraUses.map((item) => (
                <div key={item.id} className="dp-usecard dp-usecard--extra">
                  <div className="dp-extrause__row">
                    {item.image ? (
                      <button
                        type="button"
                        className="dp-thumbbtn"
                        onClick={() => {
                          setZoom(1);
                          setViewer({ src: item.image, alt: item.name || item.label });
                        }}
                      >
                        <img src={item.image} alt="" />
                      </button>
                    ) : null}
                    <div className="dp-extrause__fields">
                      <input
                        value={item.label}
                        placeholder="Type (e.g. Serum, Face wash)"
                        onChange={(e) => updateExtraUse(item.id, { label: e.target.value })}
                      />
                      <input
                        value={item.name}
                        placeholder="Product name"
                        onChange={(e) => updateExtraUse(item.id, { name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="dp-cardbar">
                    <label className="dp-uploadbtn">
                      {item.image ? "Change photo" : "Add photo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          const url = await uploadPhoto(file, "current");
                          if (url) updateExtraUse(item.id, { image: url });
                        }}
                      />
                    </label>
                    <button type="button" className="dp-removebtn" onClick={() => removeExtraUse(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="dp-textbtn" onClick={addExtraUse}>
              + Add product
            </button>
            </div>
          </section>

          <section id="dp-rx" className="dp-rx dp-block dp-block--rx">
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
            {unconfirmed.length ? <p className="dp-warn">Not confirmed: {unconfirmed.join(", ")}. Check before prescribing.</p> : null}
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
            <div className="dp-rxphoto">
              <div className="dp-rxphoto__head">
                <strong>Dr. Reshma&apos;s prescription photo</strong>
                <div className="dp-cardbar">
                  <label className="dp-uploadbtn">
                    {state.rxPhoto ? "Replace photo" : "Upload prescription photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        const url = await uploadPhoto(file, "rx");
                        if (url) update({ rxPhoto: url });
                      }}
                    />
                  </label>
                  {state.rxPhoto ? (
                    <button type="button" className="dp-removebtn" onClick={() => update({ rxPhoto: "" })}>
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
              {state.rxPhoto ? (
                <button
                  type="button"
                  className="dp-rxphoto__preview"
                  onClick={() => {
                    setZoom(1);
                    setViewer({ src: state.rxPhoto, alt: `${patient.name} — prescription` });
                  }}
                >
                  <img src={state.rxPhoto} alt="Dr. Reshma's prescription" />
                  <span>Tap to zoom</span>
                </button>
              ) : null}
            </div>

            <label className="dp-row dp-row--area">
              <span>General instructions</span>
              <textarea
                value={state.generalInstructions}
                onChange={(e) => update({ generalInstructions: e.target.value })}
                placeholder="e.g. Strict sun protection"
                rows={2}
              />
            </label>

            <div className="dp-customrx">
              <h3>Prescribed products &amp; medicines</h3>
              {state.rxItems.map((item) => (
                <div key={item.id} className="dp-customrx__card">
                  <div className="dp-extrause__row">
                    {item.image ? (
                      <button
                        type="button"
                        className="dp-thumbbtn"
                        onClick={() => {
                          setZoom(1);
                          setViewer({ src: item.image, alt: item.name || "Prescribed product" });
                        }}
                      >
                        <img src={item.image} alt="" />
                      </button>
                    ) : null}
                    <div className="dp-extrause__fields">
                      <input
                        value={item.name}
                        placeholder="Product or medicine name (e.g. Photostable Gold sunscreen)"
                        onChange={(e) => updateRxItem(item.id, { name: e.target.value })}
                      />
                      <div className="dp-rxline">
                        <input
                          value={item.when}
                          placeholder="When (e.g. Morning and night)"
                          onChange={(e) => updateRxItem(item.id, { when: e.target.value })}
                        />
                        <input
                          value={item.duration}
                          placeholder="Duration (e.g. 1 month)"
                          onChange={(e) => updateRxItem(item.id, { duration: e.target.value })}
                        />
                        <input
                          value={item.instructions}
                          placeholder="Instructions (e.g. 20 min before sun)"
                          onChange={(e) => updateRxItem(item.id, { instructions: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="dp-cardbar">
                    <label className="dp-uploadbtn">
                      {item.image ? "Change photo" : "Add photo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          const url = await uploadPhoto(file, "product");
                          if (url) updateRxItem(item.id, { image: url });
                        }}
                      />
                    </label>
                    <button type="button" className="dp-removebtn" onClick={() => removeRxItem(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <button type="button" className="dp-textbtn" onClick={addRxItem}>
                + Add prescribed item
              </button>
            </div>

            {state.extraMed.trim() ? (
              <label className="dp-row">
                <span>Another medicine (earlier note)</span>
                <input
                  className="dp-extra"
                  value={state.extraMed}
                  onChange={(e) => update({ extraMed: e.target.value })}
                  placeholder="Strength and directions"
                />
              </label>
            ) : null}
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

          <section id="dp-products" className="dp-block dp-block--products">
            <div className="dp-inner">
            <div className="dp-rx__head">
              <h2>Products</h2>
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

          <section id="dp-sheet" className="dp-sheet dp-block dp-block--sheet">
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
                <p>{mounted ? sheetDate(state.callTime) : ""}</p>
              </div>
              {allergiesText || medsText ? (
                <div className="dp-paper__history">
                  {allergiesText ? <p>Allergies: {allergiesText}</p> : null}
                  {medsText ? <p>Current medicines: {medsText}</p> : null}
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
                {state.generalInstructions.trim() ? <p>{state.generalInstructions.trim()}</p> : null}
                {state.selectedMeds.length === 0 && state.rxItems.filter((i) => i.name.trim()).length === 0 && !state.extraMed ? <p>No prescription medicine.</p> : null}
                <ul>
                  {state.rxItems
                    .filter((item) => item.name.trim())
                    .map((item) => (
                      <li key={item.id}>
                        <strong>{item.name}</strong>
                        <span>{[item.when, item.duration, item.instructions].map((s) => s.trim()).filter(Boolean).join(" · ")}</span>
                      </li>
                    ))}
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
              <button className="dp-textbtn" onClick={() => void persist()}>
                Save
              </button>
              <button className="dp-textbtn" onClick={() => void sendWhatsApp()} disabled={Boolean(block)}>
                Send sheet on WhatsApp
              </button>
              {block ? <p className="dp-hint">{block}</p> : savedNote ? <p className="dp-hint">{savedNote}</p> : null}
            </div>
            </div>
          </section>

          <section id="dp-notes" className="dp-block dp-block--notes">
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
                {patient.hautImages === false ? null : (
                  <button type="button" className="dp-facebtn" onClick={() => { setZoom(1); setViewer({ src: fileUrl(`${patient.id}/haut/${score.key}.jpg`), alt: `${score.label} marks` }); }}>
                    <img src={fileUrl(`${patient.id}/haut/${score.key}.jpg`)} alt={`${score.label} marks`} />
                  </button>
                )}
                <h2>
                  <span className={`dp-score--${scoreTone(score.score)}`}>{score.score}</span> {score.label}
                </h2>
                <p>
                  {[score.severity, score.note].filter(Boolean).join(". ")}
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

      {tab === "consult" ? (
        <div className="dp-savebar">
          <span role="status">{savedNote || "Autosaves as you type"}</span>
          <button type="button" onClick={() => void persist()}>
            Save now
          </button>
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
