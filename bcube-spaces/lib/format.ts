import type { Property, SizeUnit } from "./types";

export function formatINR(n: number): string {
  if (n >= 1e7) return `₹ ${trim(n / 1e7)} Cr`;
  if (n >= 1e5) return `₹ ${trim(n / 1e5)} L`;
  return `₹ ${n.toLocaleString("en-IN")}`;
}
const trim = (v: number) => (Math.round(v * 100) / 100).toString();

export function priceText(p: Pick<Property, "price" | "price_label"> & { price_max?: number | null }): string {
  if (p.price_label && p.price_label.trim()) return p.price_label;
  const lo = p.price, hi = p.price_max;
  if (lo != null && hi != null && Number(hi) > Number(lo)) return `${formatINR(Number(lo))} – ${formatINR(Number(hi)).replace("₹ ", "")}`;
  if (lo != null) return formatINR(Number(lo));
  if (hi != null) return `Up to ${formatINR(Number(hi))}`;
  return "Price on Request";
}

const UNIT_LABEL: Record<SizeUnit, string> = { sq_yd: "Sq. Yards", sq_ft: "Sq. Ft", acre: "Acres", gunta: "Guntas" };

export function sizeText(p: Pick<Property, "size_value" | "size_unit"> & { size_max?: number | null }): string | null {
  if (!p.size_unit || (p.size_value == null && p.size_max == null)) return null;
  const lo = p.size_value != null ? Number(p.size_value) : null;
  const hi = p.size_max != null ? Number(p.size_max) : null;
  const fmt = (n: number) => n.toLocaleString("en-IN");
  if (lo != null && hi != null && hi > lo) return `${fmt(lo)} – ${fmt(hi)} ${UNIT_LABEL[p.size_unit]}`;
  const v = (lo ?? hi)!;
  const unit = v === 1 ? UNIT_LABEL[p.size_unit].replace(/s$/, "") : UNIT_LABEL[p.size_unit];
  return `${lo == null ? "Up to " : ""}${fmt(v)} ${unit}`;
}

const RATE_UNIT: Record<SizeUnit, string> = { sq_yd: "Sq. Yard", sq_ft: "Sq. Ft", acre: "Acre", gunta: "Gunta" };

/** e.g. "₹ 8,500 – 9,200 per Sq. Ft" */
export function rateText(p: Pick<Property, "rate" | "rate_max" | "rate_unit">): string | null {
  if (!p.rate_unit || (p.rate == null && p.rate_max == null)) return null;
  const amt = (n: number) => (n >= 1e5 ? formatINR(n).replace("₹ ", "") : n.toLocaleString("en-IN"));
  const lo = p.rate != null ? Number(p.rate) : null, hi = p.rate_max != null ? Number(p.rate_max) : null;
  const range = lo != null && hi != null && hi > lo ? `${amt(lo)} – ${amt(hi)}` : amt((lo ?? hi)!);
  return `₹ ${range} per ${RATE_UNIT[p.rate_unit]}`;
}

/** Returns the YouTube video id for watch / youtu.be / shorts / embed links. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
}

export function toSqYd(value: number, unit: SizeUnit): number {
  return unit === "sq_ft" ? value / 9 : unit === "acre" ? value * 4840 : unit === "gunta" ? value * 121 : value;
}

export function digitsOnly(s: string | null | undefined): string {
  return (s ?? "").replace(/\D/g, "");
}

export function whatsappLink(number: string | null | undefined, text: string): string {
  const n = digitsOnly(number);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

/** Extracts coordinates from a pasted Google Maps link if they're present in the URL. */
export function coordsFromMapsUrl(url: string): { lat: number; lng: number } | null {
  const pats = [/@(-?\d+\.\d+),(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/];
  for (const re of pats) {
    const m = url.match(re);
    if (m) {
      const lat = parseFloat(m[1]), lng = parseFloat(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    }
  }
  return null;
}
