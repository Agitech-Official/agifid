import type { APIRoute } from 'astro';

// Contact form relay: Formspree keeps sending the notification email (and checks reCAPTCHA),
// then the lead is pushed to Odoo (contact + opportunity, company Agifid, team Sales Agifid)
// through the same token-protected webhook agitech.io uses.
// Env (Vercel, server-side only): ODOO_LEAD_URL, ODOO_LEAD_TOKEN.
export const prerender = false;

const FORMSPREE_URL = 'https://formspree.io/f/moearzwo';
const ODOO_TIMEOUT_MS = 8000;

const field = (data: FormData, key: string) => String(data.get(key) ?? '').trim();

export const POST: APIRoute = async ({ request }) => {
  const data = await request.formData();

  // 1. Formspree first: it validates the reCAPTCHA token and sends the email. Rejected = spam, stop.
  const formspree = await fetch(FORMSPREE_URL, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: data,
  }).catch(() => null);
  if (!formspree || !formspree.ok) {
    return Response.json({ ok: false }, { status: 502 });
  }

  // 2. Odoo: a failure must never block the visitor (the email above is the fallback).
  const url = import.meta.env.ODOO_LEAD_URL;
  const token = import.meta.env.ODOO_LEAD_TOKEN;
  let odoo = false;
  if (url && token) {
    const extra = [
      field(data, 'source_page') && `Page : ${field(data, 'source_page')}`,
      field(data, 'gclid') && `gclid : ${field(data, 'gclid')}`,
      field(data, 'utm_term') && `utm_term : ${field(data, 'utm_term')}`,
      field(data, 'utm_content') && `utm_content : ${field(data, 'utm_content')}`,
      field(data, 'lead_source') && `Lead Source : ${field(data, 'lead_source')}`,
      field(data, 'landing_page') && `Page d'arrivée : ${field(data, 'landing_page')}`,
    ].filter(Boolean);
    const message = [field(data, 'message'), ...extra].filter(Boolean).join('\n');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Agitech-Token': token },
        body: JSON.stringify({
          site: 'agifid',
          name: field(data, 'name'),
          email: field(data, 'email'),
          phone: field(data, 'phone'),
          company: field(data, 'company'),
          message,
          utm_source: field(data, 'utm_source'),
          utm_medium: field(data, 'utm_medium'),
          utm_campaign: field(data, 'utm_campaign'),
          lead_source: field(data, 'lead_source'),
        }),
        signal: AbortSignal.timeout(ODOO_TIMEOUT_MS),
      });
      odoo = res.ok;
      if (!res.ok) console.error('Odoo lead webhook answered', res.status);
    } catch (err) {
      console.error('Odoo lead webhook failed', err);
    }
  } else {
    console.error('ODOO_LEAD_URL / ODOO_LEAD_TOKEN not set: lead not sent to Odoo');
  }
  return Response.json({ ok: true, odoo });
};
