// Newsletter par e-mail : inscription, envoi immédiat, envois planifiés, désinscription.
// L'envoi passe par l'API HTTP de Brevo (Render gratuit bloque les ports SMTP).
// Secrets dans l'environnement de l'hébergeur : BREVO_API_KEY, NEWSLETTER_CRON_TOKEN.
import { randomBytes } from 'node:crypto';
import type { Express, Request } from 'express';
import type { Pool } from 'pg';

type Rythme = 'hebdo' | 'quinzaine' | 'mois';
const JOURS: Record<Rythme, number> = { hebdo: 7, quinzaine: 14, mois: 30 };

// Contenu de l'édition affichée à l'écran, envoyé par le front au moment de l'inscription
export type Contenu = {
  objet: string;
  preentete: string;
  domaine: string;
  tendance: {
    nom: string;
    quoi: string;
    score: number;
    lecture: string;
    fenetre: string;
    verdict: string;
  };
  opportunite: { client: string; score: number; raisons: string[] } | null;
  bonus: { titre: string; texte: string } | null;
  lien: string;
};

const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;

const echapper = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const texte = (v: unknown, max: number) =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';
const nombre = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(0, Math.min(100, Math.round(v)))
    : 0;

// Le front ne peut envoyer que des textes courts, sans HTML : ils sont échappés dans le gabarit
export function lireContenu(brut: unknown): Contenu | null {
  if (!brut || typeof brut !== 'object') return null;
  const c = brut as Record<string, unknown>;
  const t = (c.tendance ?? {}) as Record<string, unknown>;
  const o = c.opportunite as Record<string, unknown> | null | undefined;
  const b = c.bonus as Record<string, unknown> | null | undefined;
  const contenu: Contenu = {
    objet: texte(c.objet, 160),
    preentete: texte(c.preentete, 200),
    domaine: texte(c.domaine, 40),
    tendance: {
      nom: texte(t.nom, 80),
      quoi: texte(t.quoi, 400),
      score: nombre(t.score),
      lecture: texte(t.lecture, 60),
      fenetre: texte(t.fenetre, 120),
      verdict: texte(t.verdict, 40),
    },
    opportunite: o
      ? {
          client: texte(o.client, 80),
          score: nombre(o.score),
          raisons: Array.isArray(o.raisons)
            ? o.raisons.slice(0, 4).map((r) => texte(r, 160))
            : [],
        }
      : null,
    bonus: b
      ? { titre: texte(b.titre, 120), texte: texte(b.texte, 400) }
      : null,
    lien: texte(c.lien, 300),
  };
  return contenu.objet && contenu.tendance.nom ? contenu : null;
}

export function gabarit(c: Contenu, prenom: string, desinscription: string) {
  const e = echapper;
  const lien = /^https:\/\//.test(c.lien) ? c.lien : '';
  const bouton = (href: string, libelle: string) =>
    href
      ? `<p style="margin:24px 0"><a href="${e(href)}" style="background:#111;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">${e(libelle)}</a></p>`
      : '';
  const opp = c.opportunite
    ? `<h2 style="font-size:16px;margin:28px 0 8px">L'opportunité pour votre portefeuille</h2>
       <p style="margin:0"><b>${e(c.opportunite.client)}</b> · opportunité ${c.opportunite.score}/100</p>
       ${c.opportunite.raisons.length ? `<ul style="padding-left:18px;color:#444">${c.opportunite.raisons.map((r) => `<li>${e(r)}</li>`).join('')}</ul>` : ''}`
    : '';
  const bonus = c.bonus
    ? `<h2 style="font-size:16px;margin:28px 0 8px">L'inspiration inattendue</h2>
       <p style="margin:0"><b>${e(c.bonus.titre)}</b></p>
       <p style="color:#444;margin:6px 0 0">${e(c.bonus.texte)}</p>`
    : '';
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f4f6;font-family:Helvetica,Arial,sans-serif;color:#111">
<span style="display:none">${e(c.preentete)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px">
<tr><td style="padding:32px">
<p style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#666;margin:0">TrendPulse · ${e(c.domaine)}</p>
<p style="margin:16px 0 4px">${prenom ? `${e(prenom)}, votre` : 'Votre'} briefing tendances.</p>
<h1 style="font-size:28px;margin:0 0 8px">${e(c.tendance.nom)}</h1>
<p style="color:#444;margin:0">${e(c.tendance.quoi)}</p>
<table role="presentation" style="margin:20px 0;border-collapse:collapse"><tr>
<td style="padding:8px 16px 8px 0"><span style="font-size:28px;font-weight:700">${c.tendance.score}</span><span style="color:#666">/100</span><br><span style="font-size:12px;color:#666">${e(c.tendance.lecture)}</span></td>
<td style="padding:8px 0 8px 16px;border-left:1px solid #ddd"><b>${e(c.tendance.verdict)}</b><br><span style="font-size:13px;color:#444">${e(c.tendance.fenetre)}</span></td>
</tr></table>
${opp}${bonus}
${bouton(lien, 'Voir la tendance dans TrendPulse')}
<p style="font-size:12px;color:#666;border-top:1px solid #eee;padding-top:16px;margin-top:28px">
Version de démonstration : tendances, clients et scores en partie simulés. Clients génériques, aucune marque réelle.<br>
Vous recevez ce briefing parce que vous l'avez demandé sur TrendPulse.
<a href="${e(desinscription)}" style="color:#666">Se désinscrire</a>
</p>
</td></tr></table></td></tr></table></body></html>`;
}

async function envoyerMail(a: string, objet: string, html: string) {
  const { BREVO_API_KEY, BREVO_SENDER_EMAIL } = process.env;
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL)
    return { ok: false, erreur: "Envoi d'e-mails non configuré" };
  try {
    const r = await fetch(
      process.env.BREVO_API_URL ?? 'https://api.brevo.com/v3/smtp/email',
      {
        method: 'POST',
        headers: {
          'api-key': BREVO_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { email: BREVO_SENDER_EMAIL, name: 'TrendPulse' },
          to: [{ email: a }],
          subject: objet,
          htmlContent: html,
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!r.ok) {
      console.error('brevo', r.status, (await r.text()).slice(0, 300));
      return { ok: false, erreur: `Service d'envoi : ${r.status}` };
    }
    return { ok: true, erreur: null };
  } catch {
    return { ok: false, erreur: "Service d'envoi injoignable" };
  }
}

// Limite par adresse IP, en mémoire : suffisant pour une démo à une seule instance
const essais = new Map<string, number[]>();
function tropDEssais(req: Request) {
  const ip = req.ip ?? 'inconnue';
  const maintenant = Date.now();
  const recents = (essais.get(ip) ?? []).filter(
    (t) => maintenant - t < 3_600_000,
  );
  recents.push(maintenant);
  essais.set(ip, recents);
  return recents.length > 20;
}

export async function preparerTable(pool: Pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS abonnes (
      id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      prenom        TEXT NOT NULL DEFAULT '',
      rythme        TEXT NOT NULL CHECK (rythme IN ('hebdo', 'quinzaine', 'mois')),
      contenu       JSONB NOT NULL,
      jeton         TEXT NOT NULL UNIQUE,
      actif         BOOLEAN NOT NULL DEFAULT true,
      cree_le       TIMESTAMPTZ NOT NULL DEFAULT now(),
      dernier_envoi TIMESTAMPTZ
    )`);
}

export function routesNewsletter(server: Express, pool: Pool) {
  const urlPublique = () =>
    (
      process.env.PUBLIC_URL ?? 'https://trendpulse-web-vjvc.onrender.com'
    ).replace(/\/$/, '');
  const lienDesinscription = (jeton: string) =>
    `${urlPublique()}/api/newsletter/desinscription?jeton=${jeton}`;

  // Inscription et envoi immédiat de l'édition affichée à l'écran
  server.post('/api/newsletter/inscription', async (req, res) => {
    const email = texte(req.body?.email, 254).toLowerCase();
    const prenom = texte(req.body?.prenom, 60);
    const rythme = req.body?.rythme as Rythme;
    const contenu = lireContenu(req.body?.contenu);
    if (!EMAIL.test(email)) {
      res.status(400).json({ error: 'Adresse e-mail invalide' });
      return;
    }
    if (!(rythme in JOURS) || !contenu) {
      res.status(400).json({ error: 'Édition ou rythme manquant' });
      return;
    }
    if (req.body?.consentement !== true) {
      res.status(400).json({ error: 'Consentement requis' });
      return;
    }
    if (tropDEssais(req)) {
      res
        .status(429)
        .json({ error: 'Trop de demandes, réessayez dans une heure' });
      return;
    }

    const { rows } = await pool.query(
      `INSERT INTO abonnes (email, prenom, rythme, contenu, jeton)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE
         SET prenom = $2, rythme = $3, contenu = $4, actif = true
       RETURNING jeton, dernier_envoi`,
      [email, prenom, rythme, contenu, randomBytes(24).toString('hex')],
    );
    const { jeton, dernier_envoi } = rows[0];
    // Pas plus d'un envoi immédiat toutes les 2 minutes pour une même adresse
    if (
      dernier_envoi &&
      Date.now() - new Date(dernier_envoi).getTime() < 120_000
    ) {
      res
        .status(429)
        .json({ error: 'Un briefing vient de partir à cette adresse' });
      return;
    }

    const envoi = await envoyerMail(
      email,
      contenu.objet,
      gabarit(contenu, prenom, lienDesinscription(jeton)),
    );
    if (!envoi.ok) {
      res.status(503).json({ error: envoi.erreur });
      return;
    }
    await pool.query(
      'UPDATE abonnes SET dernier_envoi = now() WHERE email = $1',
      [email],
    );
    res.json({ envoye: true, email, rythme });
  });

  // Lien présent dans chaque e-mail (RGPD) : un clic suffit
  server.get('/api/newsletter/desinscription', async (req, res) => {
    const jeton = typeof req.query.jeton === 'string' ? req.query.jeton : '';
    const { rowCount } = await pool.query(
      'UPDATE abonnes SET actif = false WHERE jeton = $1',
      [jeton],
    );
    res
      .status(rowCount ? 200 : 404)
      .type('html')
      .send(
        `<!doctype html><meta charset="utf-8"><title>TrendPulse</title><body style="font-family:sans-serif;padding:40px">${
          rowCount
            ? 'Vous êtes désinscrit : vous ne recevrez plus le briefing TrendPulse.'
            : 'Lien de désinscription inconnu ou expiré.'
        }</body>`,
      );
  });

  // Appelée chaque matin par GitHub Actions : envoie aux abonnés dont c'est le tour
  server.post('/api/newsletter/envoyer-planifiees', async (req, res) => {
    const attendu = process.env.NEWSLETTER_CRON_TOKEN;
    if (!attendu || req.headers.authorization !== `Bearer ${attendu}`) {
      res.status(401).json({ error: 'Non autorisé' });
      return;
    }
    const { rows } = await pool.query(
      `SELECT email, prenom, contenu, jeton FROM abonnes
       WHERE actif AND (dernier_envoi IS NULL
         OR dernier_envoi < now() - make_interval(days =>
              CASE rythme WHEN 'hebdo' THEN 7 WHEN 'quinzaine' THEN 14 ELSE 30 END))
       LIMIT 200`,
    );
    let envoyes = 0;
    const echecs: string[] = [];
    for (const a of rows) {
      const envoi = await envoyerMail(
        a.email,
        a.contenu.objet,
        gabarit(a.contenu, a.prenom, lienDesinscription(a.jeton)),
      );
      if (envoi.ok) {
        envoyes++;
        await pool.query(
          'UPDATE abonnes SET dernier_envoi = now() WHERE email = $1',
          [a.email],
        );
      } else echecs.push(envoi.erreur ?? 'erreur');
    }
    res.json({ dus: rows.length, envoyes, echecs: echecs.length });
  });
}
