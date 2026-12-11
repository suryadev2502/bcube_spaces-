"use client";
import { useState } from "react";
import { Check } from "lucide-react";

export const DIRECTIONS = ["East", "West", "North", "South", "North-East", "North-West", "South-East", "South-West"];

/** Splits a stored value like "East, West (East – 12 units, West – 8 units)" into chips + details. */
function parse(value: string | null) {
  const v = (value ?? "").trim();
  const m = v.match(/^(.*?)(?:\s*\(([^()]*)\))?$/);
  const head = (m?.[1] ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const known = head.filter((t) => DIRECTIONS.some((d) => d.toLowerCase() === t.toLowerCase())).map((t) => DIRECTIONS.find((d) => d.toLowerCase() === t.toLowerCase())!);
  const unknown = head.filter((t) => !DIRECTIONS.some((d) => d.toLowerCase() === t.toLowerCase()));
  const details = [unknown.join(", "), m?.[2] ?? ""].filter(Boolean).join("; ");
  return { selected: known, details };
}

/** Pick one or many facings (for projects with several units) plus optional unit-wise details. */
export default function FacingPicker({ name, initial }: { name: string; initial: string | null }) {
  const init = parse(initial);
  const [selected, setSelected] = useState<string[]>(init.selected);
  const [details, setDetails] = useState(init.details);
  const toggle = (d: string) => setSelected((s) => (s.includes(d) ? s.filter((x) => x !== d) : DIRECTIONS.filter((x) => s.includes(x) || x === d)));
  const value = [selected.join(", "), details.trim() ? (selected.length ? `(${details.trim()})` : details.trim()) : ""].filter(Boolean).join(" ");

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      <span className="label">Facing <span className="normal-case tracking-normal text-stone-400">(tap all that apply)</span></span>
      <div className="flex flex-wrap gap-2">
        {DIRECTIONS.map((d) => {
          const on = selected.includes(d);
          return (
            <button key={d} type="button" onClick={() => toggle(d)} aria-pressed={on} className={`${on ? "chip-on" : "chip-off"} !py-1.5`}>
              {on && <Check className="mr-1 h-3.5 w-3.5" />}{d}
            </button>
          );
        })}
      </div>
      <input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Optional details, e.g. East – 12 units, West – 8 units" className="input mt-3" maxLength={200} />
      {value && <p className="mt-1.5 text-xs text-stone-500">Shown on website as: <b className="text-ink">{value}</b></p>}
    </div>
  );
}
