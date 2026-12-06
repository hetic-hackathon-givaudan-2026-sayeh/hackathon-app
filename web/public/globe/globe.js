// TrendPulse · globe de la fiche tendance (2 décembre 2026, demande de Gianni). Repris du composant Globe de la
// v3 (prototype-v3/src/components/Globe.jsx), sans React : la tendance part de son pays d'origine vers chaque
// pays suivi, coloré selon son verdict. Glisser pour le tourner ; un clic sur un pays le choisit, comme la liste.
// À charger après lib/d3-array.min.js et lib/d3-geo.min.js (d3, licence ISC) et globe-terres.js.
window.TPGlobe = (() => {
  // Centres approximatifs des pays [longitude, latitude].
  const COORDS = {
    FR: [2.3, 46.6], DE: [10.4, 51], IT: [12.6, 42.8], ES: [-3.7, 40.4], BE: [4.5, 50.6], GB: [-1.8, 52.6], NL: [5.3, 52.2], CH: [8.2, 46.8],
    US: [-98.6, 39.8], CA: [-106, 56], MX: [-102.5, 23.6], BR: [-51.9, -14.2], AR: [-63.6, -38.4], CO: [-74.3, 4.6], CL: [-71.5, -35.7],
    CN: [104, 34], JP: [138, 36.5], KR: [127.8, 36.4], IN: [78.9, 22], SG: [103.8, 1.35], TH: [101, 15], ID: [113.9, -0.8], AU: [134, -25.3],
    AE: [54.4, 24], SA: [45, 24], TR: [35.2, 39], EG: [30.8, 26.8], MA: [-7.1, 31.8], ZA: [24.7, -29], NG: [8.7, 9.1],
  }
  const NS = 'http://www.w3.org/2000/svg'
  const TAILLE = 320
  const creer = (nom, attrs, parent) => {
    const e = document.createElementNS(NS, nom)
    for (const k in attrs) e.setAttribute(k, attrs[k])
    if (parent) parent.appendChild(e)
    return e
  }

  // conteneur : l'élément à remplir. origine : code du pays d'origine. cibles : [{ code, nom, ton, choisi }], ton
  // valant go, urgence, trop_tard, neutre (pas de verdict affiché) ou inconnu (arrivée non estimée).
  // rotation : la vue à reprendre. surChoix(code) au clic sur un pays, surRotation(rotation) après un glissement.
  function dessiner(conteneur, { origine, nomOrigine, cibles, rotation, surChoix, surRotation }) {
    if (!window.d3 || !d3.geoOrthographic || typeof TP_TERRES === 'undefined') { conteneur.hidden = true; return }
    const a = COORDS[origine]
    const pts = cibles.filter((c) => COORDS[c.code] && c.code !== origine)
    const choisi = pts.find((c) => c.choisi)
    // Vue de départ : entre le pays d'origine et les pays suivis. Le pays choisi doit rester visible.
    let rot = rotation
    if (!rot) {
      const m = d3.geoCentroid({ type: 'MultiPoint', coordinates: [a, ...pts.map((c) => COORDS[c.code])].filter(Boolean) })
      rot = [-m[0], -m[1] * 0.6]
    }
    if (choisi && d3.geoDistance(COORDS[choisi.code], [-rot[0], -rot[1]]) > Math.PI / 2 - 0.25) rot = [-COORDS[choisi.code][0], -COORDS[choisi.code][1] * 0.6]

    conteneur.innerHTML = ''
    const svg = creer('svg', { viewBox: `0 0 ${TAILLE} ${TAILLE}`, role: 'img', 'aria-label': `Globe. Pays d'origine : ${nomOrigine}. Pays suivis : ${pts.map((c) => c.nom).join(', ')}. Faites glisser pour le tourner.` }, conteneur)
    const grad = creer('radialGradient', { id: 'gl-ombre', cx: '38%', cy: '32%', r: '75%' }, creer('defs', {}, svg))
    creer('stop', { offset: '0', class: 'gl-stop-a' }, grad)
    creer('stop', { offset: '1', class: 'gl-stop-b' }, grad)
    const sphere = creer('path', { class: 'gl-sphere' }, svg)
    const grille = creer('path', { class: 'gl-graticule' }, svg)
    const terres = creer('path', { class: 'gl-terres' }, svg)
    const GRATICULE = d3.geoGraticule10()

    // Un arc de grand cercle par pays suivi ; celui du pays choisi passe au-dessus des autres.
    const ordre = [...pts.filter((c) => !c.choisi), ...pts.filter((c) => c.choisi)]
    const arcs = a ? ordre.map((c) => {
      const interp = d3.geoInterpolate(a, COORDS[c.code])
      return {
        geo: { type: 'LineString', coordinates: Array.from({ length: 48 }, (_, i) => interp(i / 47)) },
        el: creer('path', { class: `gl-arc tv-${c.ton}${c.choisi ? ' choisi' : ''}` }, svg),
      }
    }) : []

    // Les points. Un nom pour le pays d'origine et le pays choisi seulement : en Europe, les pays sont trop
    // proches pour tous les nommer ; les autres se lisent au survol.
    const points = []
    const point = (code, nom, classe, avecNom, avecHalo) => {
      const g = creer('g', { class: `gl-pt ${classe}`, 'data-code': code }, svg)
      creer('title', {}, g).textContent = nom
      if (avecHalo) creer('circle', { r: 14, class: 'gl-halo' }, g)
      creer('circle', { r: 13, class: 'gl-zone' }, g)
      creer('circle', { r: avecHalo ? 6.5 : 5, class: 'gl-rond' }, g)
      if (avecNom) creer('text', { x: 10, y: -10, class: 'gl-nom' }, g).textContent = nom
      points.push({ code, g })
    }
    if (a) point(origine, nomOrigine, 'gl-origine', true, false)
    for (const c of ordre) point(c.code, c.nom, `gl-suivi tv-${c.ton}`, c.choisi, c.choisi)

    const proj = d3.geoOrthographic().scale(TAILLE / 2 - 6).translate([TAILLE / 2, TAILLE / 2]).clipAngle(90)
    const chemin = d3.geoPath(proj)
    function maj() {
      proj.rotate(rot)
      sphere.setAttribute('d', chemin({ type: 'Sphere' }))
      grille.setAttribute('d', chemin(GRATICULE) || '')
      terres.setAttribute('d', chemin(TP_TERRES) || '')
      for (const x of arcs) x.el.setAttribute('d', chemin(x.geo) || '')
      const centre = [-rot[0], -rot[1]]
      for (const p of points) {
        const ll = COORDS[p.code], vu = d3.geoDistance(ll, centre) < Math.PI / 2 - 0.05
        p.g.style.display = vu ? '' : 'none'
        if (!vu) continue
        const [x, y] = proj(ll)
        p.g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`)
        // Le nom passe à gauche du point près du bord droit, pour ne pas sortir du dessin.
        const nom = p.g.querySelector('.gl-nom')
        if (nom) { const gauche = x > TAILLE * 0.6; nom.setAttribute('x', gauche ? -10 : 10); nom.setAttribute('text-anchor', gauche ? 'end' : 'start') }
      }
    }
    maj()

    // Glisser fait tourner le globe ; un clic sans glisser sur un pays suivi le choisit.
    let glisse = null, attente = false
    svg.addEventListener('pointerdown', (e) => {
      const p = e.target.closest('[data-code]')
      glisse = { x: e.clientX, y: e.clientY, rot: rot.slice(), bouge: false, code: p ? p.dataset.code : null }
      svg.setPointerCapture(e.pointerId)
    })
    svg.addEventListener('pointermove', (e) => {
      if (!glisse) return
      const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y
      if (!glisse.bouge && Math.hypot(dx, dy) < 4) return
      glisse.bouge = true
      // Le dessin peut être affiché plus petit que 320 px : le glissement est ramené à son échelle.
      const k = (0.35 * TAILLE) / (svg.getBoundingClientRect().width || TAILLE)
      rot = [glisse.rot[0] + dx * k, Math.max(-60, Math.min(60, glisse.rot[1] - dy * k))]
      if (!attente) { attente = true; requestAnimationFrame(() => { attente = false; maj() }) }
    })
    svg.addEventListener('pointerup', () => {
      if (!glisse) return
      const { bouge, code } = glisse
      glisse = null
      if (bouge) { if (surRotation) surRotation(rot) } else if (code && code !== origine && surChoix) surChoix(code)
    })
    svg.addEventListener('pointercancel', () => { glisse = null })
  }

  return { dessiner, COORDS }
})()
