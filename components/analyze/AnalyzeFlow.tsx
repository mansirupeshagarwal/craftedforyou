"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SkinProfile } from "@/lib/concerns";
import type { Simulation } from "@/lib/haut";
import type { Answers } from "@/lib/market/engine";
import { fileToJpegDataUrl, toJpegDataUrl } from "./image";
import LiqaCamera from "./LiqaCamera";
import Questions from "./Questions";
import Result from "./Result";

const LIQA_LICENSE = process.env.NEXT_PUBLIC_LIQA_LICENSE?.trim() || "";

type Step = "intro" | "camera" | "analysing" | "phone" | "questions" | "result" | "error";

const SAVED = "cfy-routine";
const POLL_MS = 2000;
const POLL_LIMIT = 45; // ~90 seconds

const tips = [
  "Face a window or bright light",
  "Take off glasses and pull hair back",
  "Look straight ahead, with your face filling the frame",
  "On a laptop, upload a phone selfie. Most webcams are not sharp enough",
];

export default function AnalyzeFlow() {
  const [step, setStep] = useState<Step>("intro");
  const [error, setError] = useState("");
  const [batchId, setBatchId] = useState("");
  const [profile, setProfile] = useState<SkinProfile | null>(null);
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [demo, setDemo] = useState(false);
  const [simulation, setSimulation] = useState<Simulation | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => () => {
    stopCamera();
    runId.current++;
  }, [stopCamera]);

  // Bring the routine back after a visit to a product page. Cleared when the tab closes.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(SAVED) ?? "null");
      if (saved?.answers?.scores) {
        setAnswers(saved.answers);
        setProfile({ scores: saved.answers.scores, skinType: saved.answers.skinType });
        setSimulation(saved.simulation ?? null);
        setStep("result");
      }
    } catch {
      sessionStorage.removeItem(SAVED);
    }
  }, []);

  const showRoutine = (next: Answers) => {
    setAnswers(next);
    sessionStorage.setItem(SAVED, JSON.stringify({ answers: next, simulation }));
    setStep("result");
    window.scrollTo({ top: 0 });
  };

  const fail = (message: string) => {
    setError(message);
    setStep("error");
  };

  const openCamera = async () => {
    setError("");
    if (LIQA_LICENSE) {
      setStep("camera");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      fileRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 2560 }, height: { ideal: 1920 } },
        audio: false,
      });
      streamRef.current = stream;
      setStep("camera");
    } catch {
      fail("We couldn't open your camera. Allow camera access, or upload a selfie instead.");
    }
  };

  // Attach the stream once the <video> exists.
  useEffect(() => {
    if (step === "camera" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [step]);

  const analyse = async (image: string) => {
    const id = ++runId.current;
    setStep("analysing");

    try {
      const start = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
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
        if (poll.status === "done") return setStep("phone");
        if (poll.status === "failed" || !res.ok) {
          throw new Error(poll.message ?? poll.error ?? "We couldn't read your skin. Try again in better light.");
        }
      }
      throw new Error("That took longer than expected. Please try again.");
    } catch (e) {
      if (id === runId.current) fail(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    try {
      const image = toJpegDataUrl(video, video.videoWidth, video.videoHeight);
      stopCamera();
      void analyse(image);
    } catch (e) {
      stopCamera();
      fail(e instanceof Error ? e.message : "We couldn't take that photo.");
    }
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    stopCamera();
    try {
      void analyse(await fileToJpegDataUrl(file));
    } catch (e) {
      fail(e instanceof Error ? e.message : "We couldn't read that photo.");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const reset = () => {
    runId.current++;
    stopCamera();
    sessionStorage.removeItem(SAVED);
    setProfile(null);
    setAnswers(null);
    setSimulation(null);
    setBatchId("");
    setError("");
    setStep("intro");
  };

  return (
    <section className="az" aria-live="polite">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="user"
        hidden
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      {step === "intro" && (
        <div className="az__card az__intro">
          <span className="az__pill">AI skin analysis</span>
          <h1 className="az__title">
            Find your <em>full routine</em>
          </h1>
          <p className="az__lead">One selfie and a few questions. A full routine matched to your skin.</p>
          <ul className="az__tips">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="az__actions">
            <button className="btn btn--primary" onClick={openCamera}>
              Scan my skin
            </button>
            <button className="az__link" onClick={() => fileRef.current?.click()}>
              or upload a selfie
            </button>
          </div>
          <p className="az__fine">Your photo is used only for this analysis.</p>
        </div>
      )}

      {step === "camera" &&
        (LIQA_LICENSE ? (
          <LiqaCamera
            license={LIQA_LICENSE}
            onCapture={(blob) => void onFile(new File([blob], "selfie.jpg", { type: blob.type || "image/jpeg" }))}
            onCancel={reset}
            onError={fail}
          />
        ) : (
          <div className="az__card az__camera">
            <div className="az__viewport">
              <video ref={videoRef} playsInline muted autoPlay />
              <div className="az__guide" aria-hidden />
            </div>
            <p className="az__hint">Fit your face inside the oval and look straight ahead.</p>
            <div className="az__actions">
              <button className="btn btn--primary" onClick={capture}>
                Scan my skin
              </button>
              <button className="az__link" onClick={reset}>
                Cancel
              </button>
            </div>
          </div>
        ))}

      {step === "analysing" && (
        <div className="az__card az__wait">
          <div className="az__spinner" aria-hidden />
          <h2 className="az__title az__title--sm">Analysing your skin…</h2>
          <p className="az__lead">Checking breakouts, tone, lines and under-eye area.</p>
        </div>
      )}

      {step === "phone" && (
        <PhoneStep
          batchId={batchId}
          onDone={(p, sim) => {
            setProfile(p);
            setSimulation(sim);
            setStep("questions");
          }}
        />
      )}

      {step === "questions" && profile && <Questions profile={profile} previous={answers} onDone={showRoutine} />}

      {step === "result" && answers && (
        <Result
          answers={answers}
          demo={demo}
          simulation={simulation}
          onEdit={() => setStep("questions")}
          onRetake={reset}
        />
      )}

      {step === "error" && (
        <div className="az__card az__wait">
          <h2 className="az__title az__title--sm">That didn&apos;t work</h2>
          <p className="az__lead" role="alert">
            {error}
          </p>
          <div className="az__actions">
            <button className="btn btn--primary" onClick={reset}>
              Try again
            </button>
            <button className="az__link" onClick={() => fileRef.current?.click()}>
              Upload a selfie from your phone&apos;s camera
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function PhoneStep({ batchId, onDone }: { batchId: string; onDone: (profile: SkinProfile, sim: Simulation | null) => void }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, batchId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      onDone(data.profile, data.simulation ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <form className="az__card az__phone" onSubmit={submit} noValidate>
      <span className="az__pill">Scan complete</span>
      <h2 className="az__title az__title--sm">Your results are ready</h2>
      <p className="az__lead">Enter your mobile number to continue to your routine.</p>

      <label className="az__field">
        <span className="az__prefix">+91</span>
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="Mobile number"
          aria-label="Mobile number"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, "").slice(0, 12))}
          autoFocus
        />
      </label>
      {error && (
        <p className="az__error" role="alert">
          {error}
        </p>
      )}

      <button className="btn btn--primary az__submit" disabled={busy || phone.replace(/\s/g, "").length < 10}>
        {busy ? "Just a moment…" : "Show my results"}
      </button>
      <p className="az__fine">We&apos;ll only use your number to share your routine and updates.</p>
    </form>
  );
}
