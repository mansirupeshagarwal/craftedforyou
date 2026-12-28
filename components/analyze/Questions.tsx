"use client";

import { useState } from "react";
import type { SkinProfile } from "@/lib/concerns";
import type { Answers, Marks, SkinType } from "@/lib/market/engine";
import "@/components/market/market.css";

const SKIN_TYPES: [SkinType, string][] = [
  ["oily", "Oily"],
  ["combination", "Combination"],
  ["normal", "Normal"],
  ["dry", "Dry"],
];

const MARKS: [Marks, string][] = [
  ["none", "No marks"],
  ["brown", "Brown spots or tan"],
  ["acne", "Marks where pimples were"],
  ["patches", "Matching patches on both cheeks"],
  ["pits", "Dents or pits"],
  ["changing", "A mark that grows, bleeds, itches or changes colour"],
];

const FLAGS = [
  ["sensitive", "My skin is sensitive"],
  ["puffyEyes", "Puffy or dry eyes"],
  ["darkCircles", "Dark circles or eye lines"],
  ["prescription", "On a skin prescription"],
  ["pregnant", "Pregnant or breastfeeding"],
] as const;

export default function Questions({
  profile,
  previous,
  onDone,
}: {
  profile: SkinProfile;
  previous: Answers | null;
  onDone: (answers: Answers) => void;
}) {
  const [age, setAge] = useState(previous ? String(previous.age) : "");
  const [skinType, setSkinType] = useState<SkinType | null>(previous?.skinType ?? profile.skinType);
  const [marks, setMarks] = useState<Marks | null>(previous?.marks ?? null);
  const [flags, setFlags] = useState({
    sensitive: previous?.sensitive ?? false,
    puffyEyes: previous?.puffyEyes ?? false,
    darkCircles: previous?.darkCircles ?? false,
    prescription: previous?.prescription ?? false,
    pregnant: previous?.pregnant ?? false,
  });

  return (
    <form
      className="az__card ms ms-questions"
      onSubmit={(e) => {
        e.preventDefault();
        if (skinType && marks) onDone({ ...flags, age: Number(age), skinType, marks, scores: profile.scores });
      }}
    >
      <h2>A few quick questions</h2>
      <p className="ms-muted">A photo can&apos;t tell us these. They keep your routine safe.</p>

      <label className="ms-age">
        <span>Age</span>
        <input
          type="number"
          inputMode="numeric"
          min={10}
          max={100}
          required
          value={age}
          onChange={(e) => setAge(e.target.value)}
        />
      </label>

      <fieldset className="ms-choice">
        <legend>Skin type{profile.skinType && !previous ? " (from your scan, change it if it's wrong)" : ""}</legend>
        <div>
          {SKIN_TYPES.map(([id, label]) => (
            <label key={id}>
              <input type="radio" name="skin" required checked={skinType === id} onChange={() => setSkinType(id)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="ms-choice">
        <legend>What do your marks look like?</legend>
        <div>
          {MARKS.map(([id, label]) => (
            <label key={id}>
              <input type="radio" name="marks" required checked={marks === id} onChange={() => setMarks(id)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="ms-choice">
        <legend>Tick any that are true</legend>
        <div>
          {FLAGS.map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={flags[key]}
                onChange={(e) => setFlags((f) => ({ ...f, [key]: e.target.checked }))}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="btn btn--primary az__submit">
        Show my routine
      </button>
    </form>
  );
}
