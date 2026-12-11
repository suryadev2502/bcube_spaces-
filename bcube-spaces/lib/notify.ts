import "server-only";

// Sends new-enquiry alerts to the owner by email (Resend) and WhatsApp (CallMeBot).
// Each channel is optional: it only runs when its environment variables are set in Vercel.
//   Email:    RESEND_API_KEY, NOTIFY_EMAIL (and optionally NOTIFY_FROM once your domain is verified in Resend)
//   WhatsApp: CALLMEBOT_PHONE (e.g. +919876543210), CALLMEBOT_APIKEY
// A failed alert never blocks the enquiry — it is already saved in the admin dashboard.

export interface EnquiryAlert {
  name: string;
  phone: string;
  message: string | null;
  propertyTitle: string | null;
  propertyUrl: string | null;
  source: string;
}

const TIMEOUT_MS = 6000;

function withTimeout(url: string, init: RequestInit) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function sendEmail(e: EnquiryAlert) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return;
  const from = process.env.NOTIFY_FROM || "B Cube Spaces <onboarding@resend.dev>";
  const subject = `New enquiry: ${e.name}${e.propertyTitle ? ` — ${e.propertyTitle}` : ""}`;
  const digits = e.phone.replace(/\D/g, "");
  const wa = `https://wa.me/${digits.length === 10 ? "91" + digits : digits}`;
  const html = `
    <div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.6">
      <h2 style="margin:0 0 12px">New enquiry from your website</h2>
      <p><b>Name:</b> ${esc(e.name)}<br/>
         <b>Phone:</b> <a href="tel:${esc(e.phone)}">${esc(e.phone)}</a> · <a href="${wa}">WhatsApp</a><br/>
         <b>Property:</b> ${e.propertyTitle ? (e.propertyUrl ? `<a href="${esc(e.propertyUrl)}">${esc(e.propertyTitle)}</a>` : esc(e.propertyTitle)) : "General enquiry"}<br/>
         <b>Form:</b> ${esc(e.source)}</p>
      ${e.message ? `<p><b>Message:</b><br/>${esc(e.message).replace(/\n/g, "<br/>")}</p>` : ""}
    </div>`;
  const res = await withTimeout("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()), subject, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

async function sendWhatsApp(e: EnquiryAlert) {
  const phone = process.env.CALLMEBOT_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) return;
  const text = [
    "*New B Cube Spaces enquiry*",
    `Name: ${e.name}`,
    `Phone: ${e.phone}`,
    `Property: ${e.propertyTitle ?? "General enquiry"}`,
    e.message ? `Message: ${e.message.slice(0, 500)}` : null,
    e.propertyUrl,
  ].filter(Boolean).join("\n");
  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&apikey=${encodeURIComponent(apikey)}&text=${encodeURIComponent(text)}`;
  const res = await withTimeout(url, { method: "GET" });
  if (!res.ok) throw new Error(`CallMeBot ${res.status}`);
}

export async function notifyNewEnquiry(e: EnquiryAlert) {
  const results = await Promise.allSettled([sendEmail(e), sendWhatsApp(e)]);
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`[notify] ${i === 0 ? "email" : "whatsapp"} failed:`, r.reason instanceof Error ? r.reason.message : r.reason);
  });
}
