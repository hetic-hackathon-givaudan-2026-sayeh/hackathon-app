// Test d'envoi : envoie la maquette newsletter (édition Osmanthus, figée) à une adresse via Brevo.
// Réutilise la configuration Brevo existante (BREVO_API_KEY, BREVO_SENDER_EMAIL).
import type { Express } from 'express';

const MAQUETTE_HTML = `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fragrance · Osmanthus, à proposer maintenant · TrendPulse</title>
<style>
  :root{
    --bg:#0c0a12; --card:#161320; --panel:#1d1a28; --line:#2a2636;
    --ink:#f5f3fa; --mut:#9a94ad; --violet:#a78bfa; --violet2:#7c3aed; --lilac:#ddd6fe; --warm:#f59e0b;
  }
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#070610;font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);line-height:1.5;padding:26px 14px 60px}
  .serif{font-family:Georgia,"Times New Roman",serif}
  .wrap{max-width:660px;margin:0 auto}
  .tabs{display:flex;gap:8px;justify-content:center;margin-bottom:20px}
  .tab{display:flex;align-items:center;gap:8px;background:#141019;border:1px solid var(--line);color:var(--mut);font-size:13px;font-weight:700;padding:9px 15px;border-radius:999px}
  .tab .d{width:9px;height:9px;border-radius:50%}
  .tab.on{color:var(--ink);background:#211c30;border-color:#3a3350}
  .card{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:34px 30px;margin-bottom:16px;position:relative;overflow:hidden}
  .glow{position:absolute;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(124,58,237,.35),transparent 70%);top:-80px;left:-60px;pointer-events:none}
  .kicker{text-align:center;letter-spacing:5px;font-size:12px;font-weight:700;color:#cfc6ea;text-transform:uppercase;margin-bottom:10px;position:relative}
  h1.ed{font-size:46px;letter-spacing:-1px;font-style:italic;position:relative}
  .lede{color:var(--mut);font-size:16px;max-width:360px;margin-top:8px;position:relative}
  .hero{display:flex;align-items:center;gap:14px;margin-top:28px;flex-wrap:wrap;justify-content:center;position:relative}
  .col{display:flex;flex-direction:column;gap:14px;flex:1 1 150px;min-width:150px}
  .score{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:16px}
  .score .l{font-size:12.5px;font-weight:700;color:var(--ink)}
  .score .n{font-size:34px;font-weight:800;letter-spacing:-1px;margin:4px 0 2px}
  .score .n small{font-size:14px;color:var(--mut);font-weight:600}
  .score .s{font-size:11.5px;color:var(--mut)}
  .bar{height:6px;border-radius:999px;background:#2a2638;margin-top:10px;overflow:hidden}
  .bar>i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--violet),var(--violet2))}
  .orb{flex:0 0 190px}
  .note{display:flex;gap:12px;align-items:flex-start;margin-top:26px;position:relative}
  .note .ic{flex:0 0 34px;height:34px;border-radius:9px;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--violet)}
  .note p{font-size:14.5px;color:#c8c3d6}
  .note b{color:var(--ink)}
  .frise{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:18px;margin-top:18px;position:relative}
  .tag{display:inline-flex;align-items:center;gap:7px;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.4);color:#fbbf24;font-size:11.5px;font-weight:800;padding:5px 11px;border-radius:999px;margin-bottom:12px}
  .tag .d{width:8px;height:8px;border-radius:50%;background:var(--warm)}
  .trackrow{position:relative;height:8px;border-radius:999px;background:#2a2638;margin:6px 0 14px}
  .trackrow>.fill{position:absolute;left:0;top:0;bottom:0;width:62%;border-radius:999px;background:linear-gradient(90deg,var(--violet),var(--violet2))}
  .trackrow>.mk{position:absolute;left:45%;top:-4px;width:2px;height:16px;background:#fff}
  .frise .t{font-size:13.5px;color:var(--mut)}
  .frise .t b{color:var(--ink)}
  .who{display:flex;align-items:center;gap:12px;margin-bottom:18px}
  .ava{width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:#241f33;color:var(--violet);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px}
  .who .nm{font-weight:700;font-size:15px}
  .who .ro{font-size:12.5px;color:var(--mut)}
  h2.pz{font-size:30px;letter-spacing:-.5px;margin-bottom:14px}
  .card p.body{font-size:14.5px;color:#c8c3d6;margin-bottom:12px}
  .card p.body b{color:var(--ink)}
  .btn{display:inline-block;background:var(--lilac);color:#2a1a5e;font-weight:700;font-size:14.5px;padding:13px 22px;border-radius:999px;text-decoration:none}
  .also{font-size:12.5px;color:var(--mut);margin-top:14px}
  .idea .eye{letter-spacing:3px;font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;margin-bottom:10px}
  .idea h2{font-size:30px;letter-spacing:-.5px;max-width:60%;position:relative}
  .warmorb{position:absolute;right:-30px;top:40px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle at 40% 40%, rgba(245,158,11,.55), rgba(180,83,9,.25) 55%, transparent 72%)}
  .lnk{color:var(--violet);font-weight:700;font-size:14px;text-decoration:none;border-bottom:2px solid #3a3350;padding-bottom:2px;position:relative}
  .foot{text-align:center;padding:16px 0 4px}
  .foot .fbtn{display:inline-block;background:transparent;color:var(--ink);border:1px solid #3a3350;font-weight:700;font-size:14.5px;padding:13px 24px;border-radius:999px;text-decoration:none}
  .foot .pref{display:block;margin-top:14px;color:var(--mut);font-size:13px;text-decoration:underline}
  @media(max-width:560px){ h1.ed{font-size:36px} .idea h2{max-width:100%} .orb{order:-1} }
</style>
</head>
<body>
<div class="wrap">
  <div class="tabs">
    <span class="tab"><span class="d" style="background:#f97316"></span>Food &amp; Beverage</span>
    <span class="tab on"><span class="d" style="background:#a78bfa"></span>Fragrance</span>
    <span class="tab"><span class="d" style="background:#10b981"></span>Beauty</span>
  </div>

  <div class="card">
    <div class="glow"></div>
    <div class="kicker">TrendPulse</div>
    <h1 class="ed serif">Osmanthus.</h1>
    <p class="lede">La note d'osmanthus quitte les lancements de niche pour gagner le prestige.</p>
    <div class="hero">
      <div class="col">
        <div class="score"><div class="l">Durabilité</div><div class="n">80<small> /100</small></div><div class="s">Solidité de la tendance</div><div class="bar"><i style="width:80%"></i></div></div>
        <div class="score"><div class="l">Opportunité</div><div class="n">82<small> /100</small></div><div class="s">Potentiel à explorer</div><div class="bar"><i style="width:82%"></i></div></div>
      </div>
      <div class="orb">
        <svg viewBox="0 0 190 190" width="190" height="190">
          <defs><radialGradient id="g" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#1e1830"/><stop offset="1" stop-color="#121019"/></radialGradient></defs>
          <circle cx="95" cy="95" r="86" fill="url(#g)"/>
          <circle cx="95" cy="95" r="86" fill="none" stroke="#2a2440" stroke-width="1"/>
          <circle cx="95" cy="95" r="66" fill="none" stroke="#4c3f77" stroke-width="1" stroke-dasharray="2 5"/>
          <path d="M95 18 a77 77 0 0 1 60 123" fill="none" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/>
          <rect x="80" y="86" width="30" height="42" rx="6" fill="#2a2440" stroke="#6d5bb0"/>
          <rect x="88" y="74" width="14" height="14" rx="3" fill="#6d5bb0"/>
          <text x="95" y="110" text-anchor="middle" font-size="5.5" fill="#c4b5fd" font-family="Georgia,serif">OSMANTHUS</text>
          <g fill="#f5a524"><circle cx="118" cy="104" r="4"/><circle cx="126" cy="112" r="3.3"/><circle cx="114" cy="116" r="3"/><circle cx="124" cy="100" r="2.6"/></g>
          <path d="M112 122 q6 -10 16 -14" stroke="#86b06a" stroke-width="2" fill="none"/>
        </svg>
      </div>
      <div class="col">
        <div class="score"><div class="l">Client Fit</div><div class="n">92<small> /100</small></div><div class="s">Adéquation à Maison Ardoise</div><div class="bar"><i style="width:92%"></i></div></div>
        <div class="score"><div class="l">Confiance</div><div class="n">90<small> /100</small></div><div class="s">Solidité des preuves</div><div class="bar"><i style="width:90%"></i></div></div>
      </div>
    </div>
    <div class="note"><span class="ic">◆</span><p><b>Aura</b> — Un match fort pour Maison Ardoise, une marge courte : le timing mérite votre attention.</p></div>
    <div class="frise">
      <span class="tag"><span class="d"></span>Urgence · marge courte</span>
      <div class="trackrow"><span class="fill"></span><span class="mk"></span></div>
      <p class="t">Arrivée estimée d'après 8 cas comparables (confiance forte) ; votre cycle se règle dans l'outil. <b>Marge de 1 à 9 mois.</b> Marge courte : lancer le brief maintenant.</p>
    </div>
  </div>

  <div class="card">
    <div class="who"><div class="ava">MA</div><div><div class="nm">Maison Ardoise</div><div class="ro">Maison de parfumerie premium</div></div></div>
    <h2 class="pz serif">Une piste pour Maison Ardoise.</h2>
    <p class="body"><b>Pourquoi ce match ?</b> Même positionnement : premium et naturel ; même cible : CSP+ et 25-40 ans ; le parfum fin est sa catégorie principale.</p>
    <p class="body">Action proposée : transmettre la piste au commercial qui suit Maison Ardoise cette quinzaine, tant que la marge le permet.</p>
    <a href="#" class="btn">Proposer au commercial</a>
    <div class="also">Aussi concernés : Note Libre, Nacre &amp; Coton</div>
  </div>

  <div class="card idea">
    <div class="warmorb"></div>
    <div class="eye">Food &amp; Beverage → Fragrance</div>
    <h2 class="serif">Le prochain accord<br>se cache dans une tasse.</h2>
    <p class="body" style="max-width:62%"><b>Piste à explorer :</b> le hojicha, thé vert torréfié, pour un accord boisé et gourmand aux notes de noisette. À valider avec des données et un parfumeur.</p>
    <a href="#" class="lnk">Explorer cette piste →</a>
  </div>

  <div class="foot">
    <a href="#" class="fbtn">Ouvrir mon tableau de bord</a>
    <a href="#" class="pref">Préférences</a>
  </div>
</div>
</body>
</html>
`;

export function routesNewsletterTest(server: Express): void {
  server.post('/api/newsletter/test', async (req, res) => {
    const email = String(req.body?.email ?? '').trim();
    if (!email.includes('@')) {
      res.status(400).json({ error: 'E-mail invalide' });
      return;
    }
    const { BREVO_API_KEY, BREVO_SENDER_EMAIL } = process.env;
    if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
      res
        .status(500)
        .json({ error: 'BREVO_API_KEY ou BREVO_SENDER_EMAIL absent' });
      return;
    }
    try {
      const r = await fetch(
        process.env.BREVO_API_URL ?? 'https://api.brevo.com/v3/smtp/email',
        {
          method: 'POST',
          headers: {
            'api-key': BREVO_API_KEY,
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify({
            sender: { email: BREVO_SENDER_EMAIL, name: 'TrendPulse' },
            to: [{ email }],
            subject: '[TEST] Fragrance · Osmanthus, à proposer maintenant',
            htmlContent: MAQUETTE_HTML,
          }),
          // l'API peut se réveiller (hébergement gratuit) : jusqu'à une minute
          signal: AbortSignal.timeout(90_000),
        },
      );
      if (!r.ok) {
        res
          .status(502)
          .json({ error: `Brevo : ${r.status}`, detail: await r.text() });
        return;
      }
      res.json({ ok: true, envoye_a: email });
    } catch {
      res.status(503).json({ error: 'Envoi impossible (serveur injoignable)' });
    }
  });
}
