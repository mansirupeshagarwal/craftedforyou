"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { fileToJpegDataUrl } from "@/components/analyze/image";
import LiqaCamera from "@/components/analyze/LiqaCamera";
import type { SkinProfile } from "@/lib/concerns";
import type { Simulation } from "@/lib/haut";
import type { Answers, Marks, Scores, SkinType } from "@/lib/market/engine";
import ScanReport from "./ScanReport";

const LIQA_LICENSE = process.env.NEXT_PUBLIC_LIQA_LICENSE?.trim() || "";
const POLL_MS = 2000;
const POLL_LIMIT = 45;

type Stage = "intake" | "camera" | "upload" | "quiz" | "loading" | "error" | "report";

const STAGE_STEP: Record<Stage, number> = {
  intake: 1,
  camera: 2,
  upload: 2,
  quiz: 3,
  loading: 4,
  error: 4,
  report: 4,
};

const MESH_POINTS = [
  [50, 18], [36, 22], [64, 22], [28, 34], [72, 34], [38, 38], [62, 38], [44, 40], [56, 40],
  [50, 48], [45, 55], [55, 55], [50, 58], [40, 66], [60, 66], [50, 68], [32, 56], [68, 56],
  [36, 76], [64, 76], [50, 82], [26, 46], [74, 46],
];

const LOADING_STEPS = [
  "Uploading your photo securely",
  "Mapping facial zones",
  "Measuring lines, pores and texture",
  "Reading tone, redness and pigmentation",
  "Estimating skin age",
  "Building your personalised routine",
];

const SKIN_FACTS = [
  "Up to 80% of visible skin ageing is caused by sun exposure, not time.",
  "Your skin renews itself roughly every 28 days, slower as we age.",
  "UVA rays pass through windows, so SPF matters even indoors.",
  "Under-eye skin is up to 40% thinner than the rest of your face.",
  "Most of your skin's repair happens while you sleep.",
  "Niacinamide can help with oil, pores and redness at the same time.",
  "Consistency beats intensity: results from most actives show in 6–12 weeks.",
];

const SKIP_CONCERNS = [
  { key: "breakouts", label: "Breakouts", hint: "Active pimples" },
  { key: "marks", label: "Acne marks", hint: "Left after a pimple" },
  { key: "spots", label: "Dark spots & patches", hint: "Sun spots, melasma" },
  { key: "dull", label: "Dull or uneven skin", hint: "Lost your glow" },
  { key: "pores", label: "Oily skin & pores", hint: "Shiny by lunch" },
  { key: "dry", label: "Dryness", hint: "Tight or flaky" },
  { key: "eyes", label: "Dark circles", hint: "Tired-looking eyes" },
  { key: "lines", label: "Fine lines", hint: "Creases, less bounce" },
] as const;

export type OwnKey = "wash" | "moist" | "spf" | "eye" | "serum";
type Time = "AM" | "PM";
type Rating = "bad" | "ok" | "good";
/** What the shopper already uses: when they use it, and whether it works for them. */
export type OwnRoutine = Partial<Record<OwnKey, { times: Time[]; rating?: Rating }>>;

const OWN_PRODUCTS: { key: OwnKey; label: string }[] = [
  { key: "wash", label: "Face wash" },
  { key: "moist", label: "Moisturiser" },
  { key: "spf", label: "Sunscreen" },
  { key: "eye", label: "Under-eye gel or cream" },
  { key: "serum", label: "Serum or treatment" },
];

const RATINGS: [Rating, string][] = [
  ["bad", "Not OK"],
  ["ok", "OK"],
  ["good", "Good"],
];

/** Marks the scan can't judge. Some of them send the shopper to a dermatologist first. */
const MARK_CHIPS: [Marks, string][] = [
  ["acne", "Marks left by pimples"],
  ["patches", "Matching brown patches on both cheeks"],
  ["pits", "Acne dents or pits"],
  ["changing", "A mark that grows, bleeds, itches or changes colour"],
];

/** Eye scores below this count as puffy eyes or dark circles in the routine rules. */
const EYE_CONCERN_BELOW = 70;

function estimateScoresFromConcerns(issues: string[]): Scores {
  const s: Scores = { breakouts: 92, pigmentation: 92, evenness: 92, lines: 92, pores: 92, hydration: 85 };
  if (issues.includes("breakouts")) s.breakouts = 60;
  if (issues.includes("spots")) {
    s.pigmentation = 60;
    s.evenness = 65;
  }
  if (issues.includes("marks")) s.evenness = Math.min(s.evenness, 65);
  if (issues.includes("lines")) s.lines = 78;
  if (issues.includes("pores")) s.pores = 78;
  if (issues.includes("dull")) s.evenness = Math.min(s.evenness, 82);
  if (issues.includes("dry")) s.hydration = 60;
  return s;
}

export default function ScanFlow() {
  const [stage, setStage] = useState<Stage>("intake");
  const [consent, setConsent] = useState(true);
  const [skipScan, setSkipScan] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [pendingDataUrl, setPendingDataUrl] = useState<string | null>(null);

  // Background scan state
  const [scanStatus, setScanStatus] = useState<"idle" | "running" | "done" | "failed">("idle");
  const [scanError, setScanError] = useState("");
  const [batchId, setBatchId] = useState("");
  const [demo, setDemo] = useState(false);
  const runId = useRef(0);

  // Quiz state
  const [quizStep, setQuizStep] = useState(0);
  const [issues, setIssues] = useState<string[]>([]);
  const [ageBand, setAgeBand] = useState<"under25" | "over25" | "">("");
  const [sex, setSex] = useState<"f" | "m" | "x" | "">("");
  const [pregnant, setPregnant] = useState(false);
  const [prescription, setPrescription] = useState(false);
  const [own, setOwn] = useState<OwnRoutine>({});
  const [ownNone, setOwnNone] = useState(false);
  const [sensitive, setSensitive] = useState(false);
  const [marks, setMarks] = useState<Marks>("none");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [waConsent, setWaConsent] = useState(true);
  const [submitBusy, setSubmitBusy] = useState(false);

  // Report state
  const [profile, setProfile] = useState<SkinProfile | null>(null);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [finalAnswers, setFinalAnswers] = useState<Answers | null>(null);

  // Remember the finished scan on this device so product pages can show matches.
  useEffect(() => {
    if (!finalAnswers) return;
    try {
      localStorage.setItem(
        "uy-scan-v1",
        JSON.stringify({ answers: finalAnswers, own, skipped: skipScan, savedAt: new Date().toISOString() }),
      );
    } catch {}
    // own/skipScan are captured as they were when the scan finished.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalAnswers]);

  // Loading animation
  const [loadPct, setLoadPct] = useState(0);
  const [factIdx, setFactIdx] = useState(0);

  const fileRef = useRef<HTMLInputElement>(null);
  const owned = OWN_PRODUCTS.filter((p) => own[p.key]?.times.length);
  const steps = [
    ...(skipScan ? (["concerns", "routine"] as const) : (["about", "routine"] as const)),
    ...(owned.length ? (["ratings"] as const) : []),
    ...(skipScan ? (["about", "contact"] as const) : (["contact"] as const)),
  ];
  const currentQuizKey = steps[quizStep] ?? "about";

  const startBackgroundScan = useCallback(async (dataUrl: string) => {
    const id = ++runId.current;
    setScanStatus("running");
    setScanError("");
    setBatchId("");

    try {
      const start = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      const started = await start.json();
      if (!start.ok) throw new Error(started.error ?? "We couldn't start your scan.");
      if (id !== runId.current) return;

      setBatchId(started.batchId);
      setDemo(!!started.demo);

      for (let i = 0; i < POLL_LIMIT; i++) {
        await new Promise((r) => setTimeout(r, POLL_MS));
        if (id !== runId.current) return;

        const res = await fetch(`/api/scan?batchId=${encodeURIComponent(started.batchId)}`, { cache: "no-store" });
        const poll = await res.json();
        if (poll.status === "done") {
          setScanStatus("done");
          return;
        }
        if (poll.status === "failed" || !res.ok) {
          throw new Error(poll.message ?? poll.error ?? "We couldn't read your skin. Try again in better light.");
        }
      }
      throw new Error("That took longer than expected. Please try again.");
    } catch (e) {
      if (id === runId.current) {
        setScanError(e instanceof Error ? e.message : "Something went wrong.");
        setScanStatus("failed");
      }
    }
  }, []);

  const releaseReport = useCallback(
    async (bId: string) => {
      try {
        const res = await fetch("/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, name: name.trim(), waConsent, batchId: bId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "We couldn't load your result.");
        const p: SkinProfile = data.profile;
        setProfile(p);
        setSimulation(data.simulation ?? null);
        const eyeScore = (key: string) => p.metrics?.find((m) => m.key === key)?.score ?? 100;
        setFinalAnswers({
          age: ageBand === "under25" ? 22 : 28,
          skinType: p.skinType ?? "normal",
          sensitive,
          marks,
          prescription,
          pregnant,
          puffyEyes: eyeScore("puffiness") < EYE_CONCERN_BELOW,
          darkCircles: eyeScore("dark_circles") < EYE_CONCERN_BELOW,
          scores: p.scores,
        });
        setStage("report");
      } catch (e) {
        setScanError(e instanceof Error ? e.message : "We couldn't load your result.");
        setStage("error");
      } finally {
        setSubmitBusy(false);
      }
    },
    [ageBand, marks, name, phone, pregnant, prescription, sensitive, waConsent],
  );

  // If we're on the loading screen waiting for the background scan to finish, proceed as soon as it's done.
  useEffect(() => {
    if (stage !== "loading") return;
    if (scanStatus === "done" && batchId) {
      void releaseReport(batchId);
    } else if (scanStatus === "failed") {
      setStage("error");
    }
  }, [stage, scanStatus, batchId, releaseReport]);

  // Loading progress animation
  useEffect(() => {
    if (stage !== "loading") return;
    const started = Date.now();
    let ticks = 0;
    const id = setInterval(() => {
      const t = (Date.now() - started) / 1000;
      setLoadPct(Math.min(95, Math.round(95 * (1 - Math.exp(-t / 16)))));
      ticks++;
      if (ticks % 12 === 0) setFactIdx((f) => (f + 1) % SKIN_FACTS.length);
    }, 500);
    return () => clearInterval(id);
  }, [stage]);

  const handleCapturedBlob = async (blob: Blob) => {
    try {
      const file = new File([blob], "selfie.jpg", { type: blob.type || "image/jpeg" });
      const dataUrl = await fileToJpegDataUrl(file);
      setPhotoUrl(dataUrl);
      setSkipScan(false);
      setQuizStep(0);
      setStage("quiz");
      void startBackgroundScan(dataUrl);
    } catch (e) {
      setScanError(e instanceof Error ? e.message : "We couldn't read that photo.");
      setStage("error");
    }
  };

  const handleUploadFile = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await fileToJpegDataUrl(file);
      setPendingDataUrl(dataUrl);
      setStage("upload");
    } catch (e) {
      setScanError(e instanceof Error ? e.message : "We couldn't read that photo.");
      setStage("error");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const confirmUpload = () => {
    if (!pendingDataUrl) return;
    setPhotoUrl(pendingDataUrl);
    setSkipScan(false);
    setQuizStep(0);
    setStage("quiz");
    void startBackgroundScan(pendingDataUrl);
  };

  const restart = () => {
    runId.current++;
    setStage("intake");
    setSkipScan(false);
    setPhotoUrl(null);
    setPendingDataUrl(null);
    setScanStatus("idle");
    setScanError("");
    setBatchId("");
    setProfile(null);
    setSimulation(null);
    setFinalAnswers(null);
    setQuizStep(0);
  };

  const toggleOwn = (key: OwnKey, time: Time) => {
    setOwnNone(false);
    setOwn((prev) => {
      const times = prev[key]?.times ?? [];
      const next = times.includes(time) ? times.filter((t) => t !== time) : [...times, time].sort();
      return { ...prev, [key]: next.length ? { ...prev[key], times: next } : undefined };
    });
  };

  const phoneDigits = phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  const phoneValid = /^[6-9]\d{9}$/.test(phoneDigits);
  const nameValid = name.trim().length >= 2;

  const submitQuiz = () => {
    if (skipScan) {
      void fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          name: name.trim(),
          waConsent,
          skipped: true,
          concern: issues[0] ?? "",
        }),
      }).catch(() => {});
      setFinalAnswers({
        age: ageBand === "under25" ? 22 : 28,
        skinType: (issues.includes("dry") ? "dry" : issues.includes("pores") ? "oily" : "normal") as SkinType,
        sensitive,
        marks: marks === "none" && issues.includes("marks") ? "acne" : marks,
        prescription,
        pregnant,
        puffyEyes: false,
        darkCircles: issues.includes("eyes"),
        scores: estimateScoresFromConcerns(issues),
      });
      setStage("report");
      return;
    }

    setSubmitBusy(true);
    if (scanStatus === "done" && batchId) {
      void releaseReport(batchId);
    } else if (scanStatus === "failed") {
      setSubmitBusy(false);
      setStage("error");
    } else {
      setStage("loading");
    }
  };

  const stepNum = STAGE_STEP[stage];

  return (
    <div className="ufs page-width" style={{ "--ufs-pad-top": "32px", "--ufs-pad-bottom": "48px" } as React.CSSProperties}>
      <div id="clinicalDiagnosticShell" className={`ufs-shell ${stage === "report" ? "is-results" : ""}`}>
        <ol className="ufs-stepper" aria-label="Analysis progress">
          {[
            [1, "01", "Consent"],
            [2, "02", "Scan"],
            [3, "03", "Your details"],
            [4, "04", "Report"],
          ].map(([n, num, label]) => {
            const done = (n as number) < stepNum || (stage === "report" && n === 4);
            const current = n === stepNum && !done;
            return (
              <li key={num as string} className={`${done ? "is-done" : ""} ${current ? "is-current" : ""}`}>
                <span className="ufs-stepper__num">{num}</span>
                <span className="ufs-stepper__label">{label}</span>
              </li>
            );
          })}
        </ol>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          hidden
          onChange={(e) => void handleUploadFile(e.target.files?.[0])}
        />

        {stage === "intake" && (
          <section className="ufs-stage ufs-stage--intake">
            <div className="ufs-intro">
              <div className="ufs-intro__body">
                <h1 className="ufs-intro__title">Scan your Face. Get your routine.</h1>
                <p className="ufs-intro__lead">
                  One selfie gives you real skin scores and a routine built for you.
                </p>
                <label className="ufs-intro__consent">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>
                    <b>I&apos;m 18+ and agree to a skin read from my photo.</b>
                    <small>Photo analysed by Haut.AI.</small>
                  </span>
                </label>
                <div className="ufs-intro__actions">
                  <button
                    type="button"
                    className="ufs-intro__btn"
                    disabled={!consent}
                    onClick={() => {
                      if (LIQA_LICENSE) setStage("camera");
                      else fileRef.current?.click();
                    }}
                  >
                    Scan my face
                  </button>
                  <button
                    type="button"
                    className="ufs-intro__btn ufs-intro__btn--alt"
                    onClick={() => {
                      setSkipScan(true);
                      setQuizStep(0);
                      setStage("quiz");
                    }}
                  >
                    Skip the scan
                  </button>
                </div>
                <p className="ufs-intro__note">Skipping the scan? No photo needed, just a few quick questions.</p>
              </div>
            </div>
          </section>
        )}

        {stage === "camera" && (
          <section className="ufs-stage">
            <div className="ufs-camera">
              <div className="ufs-camera__stage">
                <div className="ufs-camera__bar">
                  <span className="ufs-live">
                    <i />
                    Live scan
                  </span>
                </div>
                <div className="ufs-camera__frame" id="diag-stage-camera" style={{ width: "100%", minHeight: "480px" }}>
                  <LiqaCamera
                    license={LIQA_LICENSE}
                    embedded
                    onCapture={(blob) => void handleCapturedBlob(blob)}
                    onCancel={() => setStage("intake")}
                    onError={(msg) => {
                      setScanError(msg);
                      setStage("error");
                    }}
                  />
                </div>
                <span className="ufs-corner ufs-corner--tl" />
                <span className="ufs-corner ufs-corner--tr" />
                <span className="ufs-corner ufs-corner--bl" />
                <span className="ufs-corner ufs-corner--br" />
              </div>
              <aside className="ufs-camera__aside">
                <span className="ufs-numeral">02</span>
                <h2 className="ufs-title">
                  Hold <em>still</em>
                </h2>
                <div className="ufs-camera__alts">
                  <span className="ufs-camera__alts-label">Or add your photo another way</span>
                  <button type="button" className="ufs-option" onClick={() => fileRef.current?.click()}>
                    <span className="ufs-option__icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </span>
                    <span className="ufs-option__title">Upload a photo</span>
                    <span className="ufs-option__text">
                      Use a recent, front-facing selfie in good light, without filters or makeup.
                    </span>
                    <span className="ufs-option__meta">JPG or PNG &middot; up to 15 MB</span>
                  </button>
                </div>
                <button type="button" className="ufs-btn ufs-btn--ghost" onClick={() => setStage("intake")}>
                  &larr; Go back
                </button>
              </aside>
            </div>
          </section>
        )}

        {stage === "upload" && pendingDataUrl && (
          <section className="ufs-stage">
            <div className="ufs-upload">
              <div className="ufs-upload__preview">
                <img src={pendingDataUrl} alt="Your selected photo" />
              </div>
              <div className="ufs-upload__aside">
                <span className="ufs-eyebrow">Photo check</span>
                <h2 className="ufs-title">
                  Looking <em>good?</em>
                </h2>
                <p className="ufs-muted">For the most accurate scores, your photo should tick all of these:</p>
                <ul className="ufs-checklist">
                  <li>
                    <strong>Front-facing, whole face visible</strong>
                    <span>Forehead to chin, looking at the camera.</span>
                  </li>
                  <li>
                    <strong>Soft, even light</strong>
                    <span>No strong shadows, backlight or flash glare.</span>
                  </li>
                  <li>
                    <strong>Bare skin, no filters</strong>
                    <span>No makeup, beauty mode or editing.</span>
                  </li>
                  <li>
                    <strong>Sharp and recent</strong>
                    <span>Taken in the last few days, not blurry.</span>
                  </li>
                </ul>
                <div className="ufs-actions ufs-actions--start">
                  <button type="button" className="ufs-btn ufs-btn--primary" onClick={confirmUpload}>
                    Use this photo
                  </button>
                  <button type="button" className="ufs-btn ufs-btn--outline" onClick={() => fileRef.current?.click()}>
                    Choose another
                  </button>
                </div>
                <button type="button" className="ufs-btn ufs-btn--ghost" onClick={() => setStage("intake")}>
                  &larr; Back
                </button>
              </div>
            </div>
          </section>
        )}

        {stage === "quiz" && (
          <section className="ufs-stage ufs-stage--quiz">
            <div className="ufs-quiz">
              <header className="ufs-quiz__head">
                <button
                  type="button"
                  className="ufs-quiz__back"
                  onClick={() => (quizStep > 0 ? setQuizStep(quizStep - 1) : restart())}
                >
                  &#8249; Back
                </button>
              </header>
              <div
                className="ufs-quiz__progress"
                style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}
                aria-hidden="true"
              >
                {steps.map((s, i) => (
                  <span key={s} className={i <= quizStep ? "is-on" : ""} />
                ))}
              </div>

              <div className="ufs-quiz__card is-entering">
                {currentQuizKey === "concerns" && (
                  <>
                    <span className="ufs-quiz__eyebrow">
                      {quizStep + 1} of {steps.length} &middot; Your concerns
                    </span>
                    <h2 className="ufs-quiz__title">
                      What bothers you <em>most</em> in the mirror?
                    </h2>
                    <p className="ufs-quiz__sub">Pick up to 3, in order. Your first tap is your #1.</p>
                    <div className="ufs-quiz__grid ufs-quiz__grid--2">
                      {SKIP_CONCERNS.map((c) => {
                        const rank = issues.indexOf(c.key);
                        return (
                          <button
                            key={c.key}
                            type="button"
                            className={`ufs-quiz__opt ufs-quiz__opt--issue ${rank > -1 ? "is-selected" : ""}`}
                            aria-pressed={rank > -1}
                            onClick={() =>
                              setIssues((prev) =>
                                prev.includes(c.key)
                                  ? prev.filter((k) => k !== c.key)
                                  : prev.length < 3
                                    ? [...prev, c.key]
                                    : prev,
                              )
                            }
                          >
                            {rank > -1 && <span className="ufs-quiz__rank">{rank + 1}</span>}
                            <span>
                              <span className="ufs-quiz__opt-label">{c.label}</span>
                              <small>{c.hint}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className="ufs-quiz__btn"
                      disabled={issues.length === 0}
                      onClick={() => setQuizStep(quizStep + 1)}
                    >
                      Continue
                    </button>
                  </>
                )}

                {currentQuizKey === "about" && (
                  <>
                    <span className="ufs-quiz__eyebrow">
                      {quizStep + 1} of {steps.length} &middot; About you
                    </span>
                    <h2 className="ufs-quiz__title">
                      {skipScan ? "A little" : "First, a little"} <em>about you.</em>
                    </h2>
                    <p className="ufs-quiz__sub">So we only recommend what&apos;s safe for you right now.</p>

                    <div className="ufs-quiz__row">
                      <div className="ufs-quiz__label">Age</div>
                      <div className="ufs-quiz__grid ufs-quiz__grid--2">
                        <button
                          type="button"
                          className={`ufs-quiz__opt ufs-quiz__opt--center ${ageBand === "under25" ? "is-selected" : ""}`}
                          onClick={() => setAgeBand("under25")}
                        >
                          <span className="ufs-quiz__opt-lg">Under 25</span>
                          <small>Gentle, preventive picks</small>
                        </button>
                        <button
                          type="button"
                          className={`ufs-quiz__opt ufs-quiz__opt--center ${ageBand === "over25" ? "is-selected" : ""}`}
                          onClick={() => setAgeBand("over25")}
                        >
                          <span className="ufs-quiz__opt-lg">25 or older</span>
                          <small>Retinol-ready, if your skin is</small>
                        </button>
                      </div>
                    </div>

                    <div className="ufs-quiz__row">
                      <div className="ufs-quiz__label">You are</div>
                      <div className="ufs-quiz__chips">
                        {(
                          [
                            ["f", "A woman"],
                            ["m", "A man"],
                            ["x", "Prefer not to say"],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            className={`ufs-quiz__chip ${sex === k ? "is-selected" : ""}`}
                            onClick={() => {
                              setSex(k);
                              if (k !== "f") setPregnant(false);
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="ufs-quiz__row">
                      <div className="ufs-quiz__label">Any of these right now?</div>
                      <div className="ufs-quiz__chips">
                        {sex === "f" && (
                          <button
                            type="button"
                            className={`ufs-quiz__chip ${pregnant ? "is-selected" : ""}`}
                            onClick={() => setPregnant((v) => !v)}
                          >
                            Pregnant or breastfeeding
                          </button>
                        )}
                        <button
                          type="button"
                          className={`ufs-quiz__chip ${prescription ? "is-selected" : ""}`}
                          onClick={() => setPrescription((v) => !v)}
                        >
                          On prescription skin meds
                        </button>
                        <button
                          type="button"
                          className={`ufs-quiz__chip ${sensitive ? "is-selected" : ""}`}
                          onClick={() => setSensitive((v) => !v)}
                        >
                          Very sensitive skin
                        </button>
                        {MARK_CHIPS.map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            className={`ufs-quiz__chip ${marks === id ? "is-selected" : ""}`}
                            onClick={() => setMarks(marks === id ? "none" : id)}
                          >
                            {label}
                          </button>
                        ))}
                        <button
                          type="button"
                          className={`ufs-quiz__chip ${!pregnant && !prescription && !sensitive && marks === "none" ? "is-selected" : ""}`}
                          onClick={() => {
                            setPregnant(false);
                            setPrescription(false);
                            setSensitive(false);
                            setMarks("none");
                          }}
                        >
                          None of these
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="ufs-quiz__btn"
                      disabled={!ageBand || !sex}
                      onClick={() => setQuizStep(quizStep + 1)}
                    >
                      Continue
                    </button>
                  </>
                )}

                {currentQuizKey === "routine" && (
                  <>
                    <span className="ufs-quiz__eyebrow">
                      {quizStep + 1} of {steps.length} &middot; Your routine
                    </span>
                    <h2 className="ufs-quiz__title">
                      What&apos;s in your routine <em>right now?</em>
                    </h2>
                    <p className="ufs-quiz__sub">Tap AM, PM or both. Skip what you don&apos;t use.</p>
                    <div className="ufs-quiz__routine">
                      {OWN_PRODUCTS.map((p) => (
                        <Fragment key={p.key}>
                          <span className="ufs-quiz__routine-name">{p.label}</span>
                          {(["AM", "PM"] as const).map((time) => {
                            const selected = !!own[p.key]?.times.includes(time);
                            return (
                              <button
                                key={time}
                                type="button"
                                className={`ufs-quiz__toggle ${selected ? "is-selected" : ""}`}
                                aria-pressed={selected}
                                aria-label={`${p.label} ${time}`}
                                disabled={p.key === "spf" && time === "PM"}
                                onClick={() => toggleOwn(p.key, time)}
                              >
                                {time}
                              </button>
                            );
                          })}
                        </Fragment>
                      ))}
                    </div>
                    <div className="ufs-quiz__chips">
                      <button
                        type="button"
                        className={`ufs-quiz__chip ${ownNone ? "is-selected" : ""}`}
                        aria-pressed={ownNone}
                        onClick={() => {
                          setOwnNone(!ownNone);
                          setOwn({});
                        }}
                      >
                        Nothing yet
                      </button>
                    </div>
                    <button
                      type="button"
                      className="ufs-quiz__btn"
                      disabled={!ownNone && !owned.length}
                      onClick={() => setQuizStep(quizStep + 1)}
                    >
                      Continue
                    </button>
                  </>
                )}

                {currentQuizKey === "ratings" && (
                  <>
                    <span className="ufs-quiz__eyebrow">
                      {quizStep + 1} of {steps.length} &middot; Your routine
                    </span>
                    <h2 className="ufs-quiz__title">
                      How is each one <em>working for you?</em>
                    </h2>
                    <p className="ufs-quiz__sub">Rate what you use. One tap each.</p>
                    <div className="ufs-quiz__rates">
                      {owned.map((p) => (
                        <div key={p.key} className="ufs-quiz__rate">
                          <div className="ufs-quiz__rate-name">
                            <span>{p.label}</span>
                            <span className="ufs-quiz__when">{own[p.key]!.times.join(" · ")}</span>
                          </div>
                          <div className="ufs-quiz__rate-opts" role="group" aria-label={`How is your ${p.label.toLowerCase()} working?`}>
                            {RATINGS.map(([value, label]) => {
                              const selected = own[p.key]?.rating === value;
                              return (
                                <button
                                  key={value}
                                  type="button"
                                  className={`ufs-quiz__rate-opt ufs-quiz__rate-opt--${value} ${selected ? "is-selected" : ""}`}
                                  aria-pressed={selected}
                                  onClick={() =>
                                    setOwn((prev) => ({ ...prev, [p.key]: { ...prev[p.key]!, rating: value } }))
                                  }
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="ufs-quiz__btn"
                      disabled={!owned.every((p) => own[p.key]?.rating)}
                      onClick={() => setQuizStep(quizStep + 1)}
                    >
                      Continue
                    </button>
                  </>
                )}

                {currentQuizKey === "contact" && (
                  <>
                    <span className="ufs-quiz__eyebrow">
                      {quizStep + 1} of {steps.length} &middot; Contact
                    </span>
                    <h2 className="ufs-quiz__title">
                      Last one. Your <em>name &amp; phone number</em>
                    </h2>
                    <p className="ufs-quiz__sub">We&apos;ll only use it to connect with you via WhatsApp or call.</p>

                    <div className="ufs-quiz__row">
                      <label className="ufs-quiz__label" htmlFor="ufs-quiz-name">
                        Your name
                      </label>
                      <input
                        type="text"
                        id="ufs-quiz-name"
                        className="ufs-quiz__input"
                        autoComplete="name"
                        placeholder="Please Enter Your Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>

                    <div className="ufs-quiz__row">
                      <label className="ufs-quiz__label" htmlFor="ufs-quiz-phone">
                        Mobile number
                      </label>
                      <div className="ufs-quiz__phone">
                        <span className="ufs-quiz__phone-code">+91</span>
                        <input
                          type="tel"
                          id="ufs-quiz-phone"
                          className="ufs-quiz__input"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          maxLength={14}
                          placeholder="Please Enter Your Mobile Number"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, "").slice(0, 12))}
                        />
                      </div>
                      <label className="ufs-quiz__consent">
                        <input
                          type="checkbox"
                          checked={waConsent}
                          onChange={(e) => setWaConsent(e.target.checked)}
                        />
                        <span>Send my skin report and skin expert advice on WhatsApp</span>
                      </label>
                    </div>

                    <button
                      type="button"
                      className="ufs-quiz__btn"
                      disabled={!nameValid || !phoneValid || !waConsent || submitBusy}
                      onClick={submitQuiz}
                    >
                      {submitBusy ? "Just a moment…" : "See my routine"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {stage === "loading" && (
          <section className="ufs-stage">
            <div className="ufs-loading">
              <div className="ufs-loading__visual">
                {photoUrl && <img src={photoUrl} alt="" />}
                <div className="ufs-mesh">
                  {MESH_POINTS.map(([x, y], i) => (
                    <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.09).toFixed(2)}s` }} />
                  ))}
                </div>
                <span className="ufs-scanline" />
                <span className="ufs-loading__pct">{loadPct}%</span>
              </div>
              <div>
                <span className="ufs-eyebrow">Analysing</span>
                <h2 className="ufs-title">
                  Reading your <em>skin{name ? `, ${name.trim()}` : ""}</em>
                </h2>
                <p className="ufs-muted">This usually takes 20–40 seconds. Please keep this tab open.</p>
                <div className="ufs-progress ufs-progress--lg">
                  <span style={{ width: `${loadPct}%` }} />
                </div>
                <ol className="ufs-steps">
                  {LOADING_STEPS.map((s, idx) => {
                    const active = Math.min(LOADING_STEPS.length - 1, Math.floor((loadPct / 95) * LOADING_STEPS.length));
                    return (
                      <li key={s} className={idx < active ? "is-done" : idx === active ? "is-active" : ""}>
                        <i />
                        {s}
                      </li>
                    );
                  })}
                </ol>
                <div className="ufs-fact" aria-live="polite">
                  <span className="ufs-fact__label">Did you know?</span>
                  <p>{SKIN_FACTS[factIdx]}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {stage === "error" && (
          <section className="ufs-stage">
            <div className="ufs-error">
              <div className="ufs-error__icon">!</div>
              <h2 className="ufs-title ufs-title--sm">
                We couldn&apos;t finish your <em>analysis</em>
              </h2>
              <p className="ufs-muted">{scanError || "The connection was interrupted."}</p>
              <div className="ufs-actions">
                <button type="button" className="ufs-btn ufs-btn--primary" onClick={restart}>
                  Retake photo
                </button>
                <button type="button" className="ufs-btn ufs-btn--outline" onClick={() => fileRef.current?.click()}>
                  Upload a selfie
                </button>
              </div>
            </div>
          </section>
        )}

        {stage === "report" && finalAnswers && (
          <section className="ufs-stage ufs-stage--report">
            <ScanReport
              answers={finalAnswers}
              own={own}
              profile={profile}
              photoUrl={photoUrl}
              batchId={batchId}
              initialSim={simulation}
              skipped={skipScan}
              demo={demo}
              onRetake={restart}
              onDeletePhoto={() => setPhotoUrl(null)}
            />
          </section>
        )}
      </div>

      <p className="ufs-disclaimer">Dermat-backed • For cosmetic guidance, not a medical diagnosis.</p>
    </div>
  );
}
