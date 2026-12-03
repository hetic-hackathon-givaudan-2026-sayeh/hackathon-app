// Newsletter par e-mail : inscription, envoi immédiat, envois planifiés, désinscription.
// L'envoi passe par l'API HTTP de Brevo (Render gratuit bloque les ports SMTP).
// Secrets dans l'environnement de l'hébergeur : BREVO_API_KEY, NEWSLETTER_CRON_TOKEN.
import { randomBytes } from 'node:crypto';
import type { Express, Request } from 'express';
import type { Pool } from 'pg';

type Rythme = 'hebdo' | 'quinzaine' | 'mois';
const JOURS: Record<Rythme, number> = { hebdo: 7, quinzaine: 14, mois: 30 };

// Contenu de l'édition affichée à l'écran, envoyé par le front au moment de l'inscription
export type Riche = {
  theme: 'food' | 'fragrance' | 'beauty';
  // Mode réel : tendances et scores issus du modèle data (mention de pied de page et pastille)
  reel: boolean;
  periode: string;
  cible: string;
  courbe: number[];
  croissance: number | null;
  scores: {
    durabilite: number;
    fit: number | null;
    opportunite: number | null;
    confiance: number;
  };
  guide: { nom: string; symbole: string; texte: string };
  temps: {
    verdict: 'go' | 'urgence' | 'trop_tard' | 'surveiller';
    // Le modèle data n'a pas pu estimer de fenêtre : on n'affiche aucun délai
    nonEstimee: boolean;
    statut: string;
    min: number;
    max: number;
    cycle: number;
    echelle: number;
    cas: number;
    confiance: string;
    marge: string;
    phrase: string;
  };
  client: {
    nom: string;
    type: string;
    pourquoi: string;
    action: string;
    autres: string[];
  } | null;
  bonus: { secteurs: string; lien: string };
};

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
  // Présent depuis la mise en forme v2 ; absent dans les inscriptions plus anciennes
  riche?: Riche;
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
const nombre = (v: unknown, max = 100) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(0, Math.min(max, Math.round(v)))
    : 0;
const nombreOuNul = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) ? nombre(v) : null;
const httpsOuVide = (v: unknown) => {
  const u = texte(v, 300);
  return /^https:\/\//.test(u) ? u : '';
};

function lireRiche(brut: unknown): Riche | undefined {
  if (!brut || typeof brut !== 'object') return undefined;
  const r = brut as Record<string, unknown>;
  const theme = ['food', 'fragrance', 'beauty'].includes(r.theme as string)
    ? (r.theme as Riche['theme'])
    : 'fragrance';
  const sc = (r.scores ?? {}) as Record<string, unknown>;
  const g = (r.guide ?? {}) as Record<string, unknown>;
  const t = (r.temps ?? {}) as Record<string, unknown>;
  const cl = r.client as Record<string, unknown> | null | undefined;
  const b = (r.bonus ?? {}) as Record<string, unknown>;
  const verdict = ['go', 'urgence', 'trop_tard', 'surveiller'].includes(
    t.verdict as string,
  )
    ? (t.verdict as Riche['temps']['verdict'])
    : 'go';
  return {
    theme,
    reel: r.reel === true,
    periode: texte(r.periode, 40),
    cible: texte(r.cible, 40),
    courbe: Array.isArray(r.courbe)
      ? r.courbe.slice(0, 40).map((v) => nombre(v))
      : [],
    croissance:
      typeof r.croissance === 'number' && Number.isFinite(r.croissance)
        ? Math.max(-999, Math.min(999, Math.round(r.croissance)))
        : null,
    scores: {
      durabilite: nombre(sc.durabilite),
      fit: nombreOuNul(sc.fit),
      opportunite: nombreOuNul(sc.opportunite),
      confiance: nombre(sc.confiance),
    },
    guide: {
      nom: texte(g.nom, 20),
      symbole: texte(g.symbole, 4),
      texte: texte(g.texte, 200),
    },
    temps: {
      verdict,
      nonEstimee: verdict === 'surveiller' || t.nonEstimee === true,
      statut: texte(t.statut, 60),
      min: nombre(t.min, 120),
      max: nombre(t.max, 120),
      cycle: nombre(t.cycle, 120),
      echelle: Math.max(6, nombre(t.echelle, 120)),
      cas: nombre(t.cas, 999),
      confiance: texte(t.confiance, 30),
      marge: texte(t.marge, 30),
      phrase: texte(t.phrase, 120),
    },
    client: cl
      ? {
          nom: texte(cl.nom, 60),
          type: texte(cl.type, 80),
          pourquoi: texte(cl.pourquoi, 400),
          action: texte(cl.action, 240),
          autres: Array.isArray(cl.autres)
            ? cl.autres.slice(0, 5).map((a) => texte(a, 60))
            : [],
        }
      : null,
    bonus: { secteurs: texte(b.secteurs, 60), lien: httpsOuVide(b.lien) },
  };
}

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
    riche: lireRiche(c.riche),
  };
  return contenu.objet && contenu.tendance.nom ? contenu : null;
}

// Couleurs des trois éditions, reprises de l'écran Newsletter (styles/newsletter.css)
const THEMES = {
  food: {
    accent: '#dcef87',
    second: '#7fc495',
    fond: '#0f1812',
    carte: '#18241b',
    doux: '#b9c2ad',
    texte: '#f3f6ea',
  },
  fragrance: {
    accent: '#dcc6f7',
    second: '#a28ae6',
    fond: '#15101c',
    carte: '#201a2a',
    doux: '#bdb2cb',
    texte: '#f6f1fb',
  },
  beauty: {
    accent: '#ffc9b3',
    second: '#f08f80',
    fond: '#1a1213',
    carte: '#271c1d',
    doux: '#cdb6ae',
    texte: '#fbf2ee',
  },
};
const COULEUR_VERDICT = {
  go: '#7fd39a',
  urgence: '#f5c26b',
  trop_tard: '#f08f80',
  surveiller: '#b9b2d6',
};

// Gabarit HTML compatible messageries : tableaux et styles en ligne, sans feuille de style ni script.
// Mise en forme épurée : une carte « héros » (courbe + un seul grand chiffre), puis l'essentiel en quelques lignes.
export function gabarit(c: Contenu, prenom: string, desinscription: string) {
  if (!c.riche) return gabaritSimple(c, prenom, desinscription);
  const e = echapper;
  const r = c.riche;
  const T = THEMES[r.theme];
  const t = r.temps;
  const lien = /^https:\/\//.test(c.lien) ? c.lien : '';
  const police = 'font-family:Helvetica,Arial,sans-serif';
  const titre = "font-family:Georgia,'Times New Roman',serif";
  const nuit = '#07090d';
  const ligne = 'rgba(255,255,255,.08)';

  // Courbe en barres : pas de SVG ni d'image, que Gmail bloque. Les dernières barres sont en couleur.
  const H = 96;
  const courbe = r.courbe.length
    ? `<tr><td style="padding:22px 22px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${r.courbe
        .map((v, i) => {
          const haut = Math.max(4, Math.round((v / 100) * H));
          const recent = i >= r.courbe.length - 4;
          return `<td valign="bottom" style="height:${H}px;padding:0 2px"><div style="height:${haut}px;background:${recent ? T.accent : 'rgba(255,255,255,.16)'};border-radius:4px 4px 0 0;font-size:0;line-height:0">&nbsp;</div></td>`;
        })
        .join('')}</tr></table></td></tr>`
    : '';

  const chiffre = r.scores.opportunite ?? r.scores.durabilite;
  const libelleChiffre =
    r.scores.opportunite !== null && r.client
      ? `Opportunité pour ${r.client.nom}`
      : 'Durabilité de la tendance';
  const croissance =
    r.croissance === null
      ? ''
      : ` · ${r.croissance > 0 ? '+' : ''}${r.croissance} % sur un an`;

  const heros = `<tr><td style="padding:20px 24px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${nuit}" style="background:${nuit};background-image:linear-gradient(180deg,${nuit} 55%,${T.accent}26 100%);border:1px solid ${ligne};border-bottom:3px solid ${T.accent};border-radius:28px;box-shadow:0 24px 60px -28px ${T.accent}">
<tr><td style="padding:22px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td style="${police};font-size:13px;color:${T.doux}">${e(c.domaine.replace(' & Beverage', ''))} · ${e(r.cible)}</td>
  <td align="right"><span style="${police};font-size:12px;font-weight:700;color:${nuit};background:${COULEUR_VERDICT[t.verdict]};border-radius:999px;padding:6px 12px;white-space:nowrap">${e(t.statut)}</span></td>
</tr></table></td></tr>
${courbe}
<tr><td align="center" style="padding:18px 24px 0;${police};font-size:14px;color:${T.doux}">${e(libelleChiffre)}</td></tr>
<tr><td align="center" style="padding:2px 24px 0;${police};font-size:76px;line-height:1;font-weight:700;letter-spacing:-.02em;color:#ffffff">${chiffre}<span style="font-size:22px;font-weight:400;color:${T.doux}"> /100</span></td></tr>
<tr><td align="center" style="padding:10px 24px 26px;${police};font-size:13px;color:${T.doux}">${e(c.tendance.nom)}${e(croissance)}</td></tr>
</table></td></tr>`;

  const mini = (nom: string, v: number | null) =>
    `<td align="center" width="33%" style="padding:14px 4px;${police}"><div style="font-size:22px;font-weight:700;color:${T.texte}">${v === null ? '—' : v}</div><div style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:${T.doux};margin-top:4px">${e(nom)}</div></td>`;

  const bouton = (href: string, libelle: string) =>
    href
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr><td style="background:${T.accent};border-radius:999px"><a href="${e(href)}" style="display:inline-block;padding:13px 24px;${police};font-size:14px;font-weight:700;color:${nuit};text-decoration:none">${e(libelle)}</a></td></tr></table>`
      : '';

  const client = r.client
    ? `<tr><td style="padding:28px 32px 0;${titre};font-size:24px;color:${T.texte}">Une piste pour ${e(r.client.nom)}.</td></tr>
<tr><td style="padding:10px 32px 0;${police};font-size:15px;line-height:1.6;color:${T.doux}">${e(r.client.pourquoi)}</td></tr>
<tr><td style="padding:0 32px">${bouton(lien, 'Préparer le rendez-vous →')}</td></tr>`
    : `<tr><td style="padding:28px 32px 0;${police};font-size:15px;line-height:1.6;color:${T.doux}">Aucun client de votre portefeuille n'est concerné : tendance à surveiller.</td></tr>
<tr><td style="padding:0 32px">${bouton(lien, 'Voir la tendance →')}</td></tr>`;

  const bonus = c.bonus
    ? `<tr><td style="padding:28px 32px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${ligne}"><tr><td style="padding-top:20px;${police};font-size:14px;line-height:1.6;color:${T.doux}">
<span style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:${T.accent}">Inspiration · ${e(r.bonus.secteurs)}</span><br>
<b style="color:${T.texte}">${e(c.bonus.titre)}</b> ${e(c.bonus.texte)}${r.bonus.lien ? ` <a href="${e(r.bonus.lien)}" style="color:${T.accent};text-decoration:none;font-weight:700;white-space:nowrap">Explorer →</a>` : ''}
</td></tr></table></td></tr>`
    : '';

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${e(c.objet)}</title></head>
<body style="margin:0;padding:0;background:${T.fond}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${e(c.preentete)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${T.fond}" style="background:${T.fond}"><tr><td align="center" style="padding:24px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">

<tr><td style="padding:8px 32px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td style="${police};font-size:14px;letter-spacing:.3em;font-weight:700;color:${T.texte}"><span style="color:${T.accent}">●</span> TRENDPULSE</td>
  <td align="right"><span style="${police};font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:${T.doux};border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:4px 10px;white-space:nowrap">${r.reel ? 'Données du modèle' : 'Données simulées'}</span></td>
</tr></table></td></tr>

<tr><td style="padding:28px 32px 0;${police};font-size:15px;color:${T.doux}">${prenom ? `${e(prenom)}, votre` : 'Votre'} briefing ${e(r.periode)}.</td></tr>
${heros}

<tr><td style="padding:30px 32px 0;${titre};font-size:38px;line-height:1.1;color:${T.texte}${r.theme === 'fragrance' ? ';font-style:italic' : ''}">${e(c.tendance.nom)}.</td></tr>
<tr><td style="padding:12px 32px 0;${police};font-size:15px;line-height:1.6;color:${T.doux}">${e(c.tendance.quoi)}</td></tr>

<tr><td style="padding:20px 32px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${ligne};border-bottom:1px solid ${ligne}"><tr>
${mini('Durabilité', r.scores.durabilite)}${mini('Client Fit', r.scores.fit)}${mini('Confiance', r.scores.confiance)}
</tr></table></td></tr>

<tr><td style="padding:18px 32px 0;${police};font-size:14px;line-height:1.6;color:${T.doux}">${
    t.nonEstimee
      ? `Arrivée en ${e(r.cible)} : <b style="color:${T.texte}">fenêtre non estimée</b>, le modèle manque de cas comparables. <span style="color:${COULEUR_VERDICT[t.verdict]}">${e(t.phrase)}.</span>`
      : `Arrivée en ${e(r.cible)} dans <b style="color:${T.texte}">${t.min} à ${t.max} mois</b>, pour un cycle de ${t.cycle} mois : marge de ${e(t.marge)} mois. <span style="color:${COULEUR_VERDICT[t.verdict]}">${e(t.phrase)}.</span>`
  }</td></tr>

${client}
${bonus}

<tr><td style="padding:36px 32px 8px;${police};font-size:12px;line-height:1.6;color:${T.doux}">
${r.reel ? 'Tendances et scores issus du modèle data, clients génériques.' : 'Démonstration : tendances, clients et scores en partie simulés, clients génériques.'} Indices sur 100, pas des probabilités de succès.<br>
Vous recevez ce briefing parce que vous l'avez demandé sur TrendPulse. <a href="${e(desinscription)}" style="color:${T.doux}">Se désinscrire</a>
</td></tr>
</table></td></tr></table></body></html>`;
}

// Mise en forme des inscriptions antérieures, sans les champs détaillés
function gabaritSimple(c: Contenu, prenom: string, desinscription: string) {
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
