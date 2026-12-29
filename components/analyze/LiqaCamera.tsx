"use client";

import { createElement, useEffect, useRef, useState } from "react";

const LIQA_SCRIPT = "https://liqa.haut.ai/liqa.js";

type LiqaCapture = { blob(): Promise<Blob> };

let scriptPromise: Promise<void> | null = null;

function loadLiqaScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (customElements.get("hautai-liqa")) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${LIQA_SCRIPT}"]`);
    if (existing) {
      customElements.whenDefined("hautai-liqa").then(() => resolve(), reject);
      return;
    }
    const script = document.createElement("script");
    script.type = "module";
    script.src = LIQA_SCRIPT;
    script.onload = () => customElements.whenDefined("hautai-liqa").then(() => resolve(), reject);
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Could not load the smart camera. Upload a selfie instead."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export default function LiqaCamera({
  license,
  onCapture,
  onCancel,
  onError,
  embedded = false,
}: {
  license: string;
  onCapture: (blob: Blob) => void;
  onCancel: () => void;
  onError: (message: string) => void;
  embedded?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(() => typeof window !== "undefined" && !!customElements.get("hautai-liqa"));

  useEffect(() => {
    let active = true;
    loadLiqaScript()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) onError(err instanceof Error ? err.message : "Could not load the smart camera.");
      });
    return () => {
      active = false;
    };
  }, [onError]);

  useEffect(() => {
    const el = ref.current;
    if (!ready || !el) return;

    const handleCaptures = async (event: Event) => {
      const detail = (event as CustomEvent<LiqaCapture[] | LiqaCapture>).detail;
      const first = Array.isArray(detail) ? detail[0] : detail;
      if (!first?.blob) return onError("We couldn't read that photo. Please try again.");
      try {
        onCapture(await first.blob());
      } catch {
        onError("We couldn't read that photo. Please try again.");
      }
    };

    const handleClose = () => onCancel();
    const handleError = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string } | undefined>).detail;
      onError(detail?.message || "The smart camera hit a problem. Try uploading a selfie instead.");
    };

    el.addEventListener("captures", handleCaptures);
    el.addEventListener("close", handleClose);
    el.addEventListener("error", handleError);
    return () => {
      el.removeEventListener("captures", handleCaptures);
      el.removeEventListener("close", handleClose);
      el.removeEventListener("error", handleError);
    };
  }, [ready, onCapture, onCancel, onError]);

  if (embedded) {
    return ready ? (
      createElement("hautai-liqa", {
        ref,
        license,
        preset: "face",
        sources: "front_camera",
        "required-lighting": "none",
        style: { display: "block", width: "100%", height: "100%" },
      })
    ) : (
      <div style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", color: "#fff", fontSize: "1.4rem" }}>
        Starting smart camera…
      </div>
    );
  }

  return (
    <div className="az__card az__camera az__camera--liqa">
      <div className="az__liqa">
        {ready ? (
          createElement("hautai-liqa", {
            ref,
            license,
            preset: "face",
            sources: "front_camera,upload",
            "required-lighting": "none",
          })
        ) : (
          <div className="az__liqa-loading">
            <div className="az__spinner" aria-hidden />
            <p className="az__hint">Starting smart camera…</p>
          </div>
        )}
      </div>
      <div className="az__actions">
        <button className="az__link" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
