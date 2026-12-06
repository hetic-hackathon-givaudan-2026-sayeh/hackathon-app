// Jeu de démonstration de TrendPulse (1er décembre 2026). Toutes les données sont simulées.
// Scores, intervalles et confiances : moteur de la v3, calculés pour un cycle de 9 mois.
// Aucune marque réelle.
import plus from './tendances-plus.json';
import v3 from './v3.json';

export type Secteur = 'food' | 'fragrance' | 'beauty';
export type Rubrique = 'proposer' | 'surveiller' | 'ailleurs';
export type Verdict = 'go' | 'urgence' | 'trop_tard' | 'surveiller';
export type Rythme = 'hebdo' | 'quinzaine' | 'mois';

export type Client = {
  id: string;
  nom: string;
  type: string;
  secteur: Secteur | '';
  marches: string[];
  importe?: boolean;
};

export type Match = {
  client: string;
  opp: number;
  fit: number;
  raisons: string[];
};

export type Source = {
  texte: string;
  type: string;
  marche: string;
  date: string;
};

export type Tendance = {
  id: string;
  nom: string;
  secteur: Secteur;
  rubrique: Rubrique;
  quoi: string;
  pourquoi: string;
  photo: string;
  pos: string;
  phrase: string;
  notes: string;
  origine: string;
  cible: string;
  stade: string;
  etape?: string;
  tds: {
    score: number;
    lecture: string;
    criteres: [string, number][];
    penalite: number;
  };
  confiance: { score: number; details: string[] };
  // Mode réel : fenêtre d'arrivée calculée par le modèle data, marché par marché
  marches?: {
    code: string;
    min: number | null;
    max: number | null;
    cas: number;
    confiance: string;
  }[];
  // Mode réel : projection statistique du modèle data (tous marchés), à titre indicatif
  projection?: {
    direction: 'hausse' | 'declin' | 'plateau' | null;
    fiabilite: string;
  };
  signaux: number;
  sources: Source[];
  fenetre: {
    min: number;
    max: number;
    cas: number;
    confiance: string;
    // Mode réel : le modèle data n'a pas pu estimer de délai (message du modèle)
    nonEstimee?: string;
  };
  matching: Match[];
};

export type CritereV3 = {
  nom: string;
  poids: string;
  note: number;
  source: string;
  penalite: boolean;
};
export type SerieV3 = {
  serie: (number | null)[];
  croissance: number;
  tds: { score: number; lecture: string; criteres: CritereV3[] };
};
export const V3 = v3 as {
  semaines: number;
  etiquettes: string[];
  buzz: number[];
  tendances: Record<string, SerieV3>;
};

export const SECTEURS: Record<Secteur, string> = {
  food: 'Food & Beverage',
  fragrance: 'Fragrance',
  beauty: 'Beauty',
};

// Givaudan travaille dans le monde entier : on choisit d'abord un continent, puis des pays.
export const CONTINENTS: Record<
  string,
  { nom: string; pays: Record<string, string> }
> = {
  europe: {
    nom: 'Europe',
    pays: {
      FR: 'France',
      DE: 'Allemagne',
      IT: 'Italie',
      ES: 'Espagne',
      BE: 'Belgique',
      GB: 'Royaume-Uni',
      NL: 'Pays-Bas',
      CH: 'Suisse',
    },
  },
  amnord: {
    nom: 'Amérique du Nord',
    pays: { US: 'États-Unis', CA: 'Canada' },
  },
  amlatine: {
    nom: 'Amérique latine',
    pays: {
      MX: 'Mexique',
      BR: 'Brésil',
      AR: 'Argentine',
      CO: 'Colombie',
      CL: 'Chili',
    },
  },
  asie: {
    nom: 'Asie-Pacifique',
    pays: {
      CN: 'Chine',
      JP: 'Japon',
      KR: 'Corée du Sud',
      IN: 'Inde',
      SG: 'Singapour',
      TH: 'Thaïlande',
      ID: 'Indonésie',
      AU: 'Australie',
    },
  },
  mea: {
    nom: 'Moyen-Orient et Afrique',
    pays: {
      AE: 'Émirats arabes unis',
      SA: 'Arabie saoudite',
      TR: 'Turquie',
      EG: 'Égypte',
      MA: 'Maroc',
      ZA: 'Afrique du Sud',
      NG: 'Nigeria',
    },
  },
};
export const NOMS_PAYS: Record<string, string> = Object.assign(
  {},
  ...Object.values(CONTINENTS).map((c) => c.pays),
);

// Clients A à F : ceux de la v3. G et H : ajoutés pour donner trois clients à un commercial Fragrance.
export const CLIENTS: Client[] = [
  {
    id: 'A',
    nom: 'Client A',
    type: 'Boissons premium',
    secteur: 'food',
    marches: ['FR', 'BE'],
  },
  {
    id: 'B',
    nom: 'Client B',
    type: 'Confiserie artisanale',
    secteur: 'food',
    marches: ['FR'],
  },
  {
    id: 'C',
    nom: 'Client C',
    type: 'Produits laitiers',
    secteur: 'food',
    marches: ['FR', 'DE', 'IT'],
  },
  {
    id: 'D',
    nom: 'Client D',
    type: 'Snacking salé',
    secteur: 'food',
    marches: ['FR', 'ES'],
  },
  {
    id: 'E',
    nom: 'Client E',
    type: 'Maison de parfumerie premium',
    secteur: 'fragrance',
    marches: ['FR', 'IT'],
  },
  {
    id: 'F',
    nom: 'Client F',
    type: 'Soin visage',
    secteur: 'beauty',
    marches: ['FR', 'DE'],
  },
  {
    id: 'G',
    nom: 'Client G',
    type: 'Parfums accessibles',
    secteur: 'fragrance',
    marches: ['FR', 'ES'],
  },
  {
    id: 'H',
    nom: 'Client H',
    type: 'Soins corps parfumés',
    secteur: 'fragrance',
    marches: ['FR', 'DE'],
  },
];

const BASE: Record<string, Tendance> = {
  osmanthus: {
    id: 'osmanthus',
    nom: 'Osmanthus',
    secteur: 'fragrance',
    rubrique: 'proposer',
    quoi: "La note d'osmanthus quitte les lancements de niche pour gagner le prestige.",
    pourquoi:
      "Il reste de quoi développer avant son arrivée en France, mais la marge est courte : c'est le moment de lancer le brief.",
    photo: 'photos/botanical.jpg',
    pos: '70% 50%',
    phrase:
      "Repérée dans de plus en plus de lancements de niche et reprise par la presse spécialisée, la note d'osmanthus passe de la niche au prestige.",
    notes: 'abricot, cuir doux, floral, thé',
    origine: 'Chine',
    cible: 'France',
    stade: 'Accélération',
    etape: 'de la niche vers le prestige',
    tds: {
      score: 80,
      lecture: 'Tendance validée',
      criteres: [
        ['Persistance dans le temps', 78],
        ['Régularité de croissance', 76],
        ['Diversité des sources', 100],
        ['Diffusion géographique et catégorielle', 70],
        ['Adoption précoce crédible', 72],
      ],
      penalite: 0,
    },
    confiance: {
      score: 90,
      details: [
        '6 types de sources sur 8',
        '36 mois d’historique',
        'mise à jour il y a 5 jours',
        '68 % des signaux sur le marché visé',
        '8 cas comparables',
      ],
    },
    signaux: 76,
    sources: [
      {
        texte:
          "Quatre eaux de parfum de niche avec l'osmanthus en tête de pyramide",
        type: 'Lancements produits',
        marche: 'France',
        date: 'nov. 2026',
      },
      {
        texte: 'Matière de l’année citée par un magazine de la parfumerie',
        type: 'Presse professionnelle',
        marche: 'France',
        date: 'oct. 2026',
      },
      {
        texte: 'Procédé d’extraction d’absolue déposé',
        type: 'Brevets',
        marche: 'Chine',
        date: 'sept. 2026',
      },
    ],
    fenetre: { min: 10, max: 18, cas: 8, confiance: 'forte' },
    matching: [
      {
        client: 'E',
        opp: 82,
        fit: 92,
        raisons: [
          'Même positionnement : premium et naturel',
          'Même cible : CSP+ et 25-40 ans',
          'Le parfum fin est sa catégorie principale',
          'Prochaine fenêtre de lancement dans 12 mois environ',
        ],
      },
      {
        client: 'G',
        opp: 76,
        fit: 77,
        raisons: [
          'Le parfum fin est sa catégorie principale',
          'Peut agir vite : prochaine fenêtre de lancement dans 8 mois environ',
          'Cible en partie commune : 25-40 ans',
          'La France fait partie de ses marchés actifs',
        ],
      },
      {
        client: 'H',
        opp: 71,
        fit: 65,
        raisons: [
          'La France fait partie de ses marchés actifs',
          'Cible en partie commune : 25-40 ans',
          'Catégorie différente (soins corps) : une déclinaison à imaginer',
        ],
      },
    ],
  },
  'lait-de-riz': {
    id: 'lait-de-riz',
    nom: 'Accord lait de riz',
    secteur: 'fragrance',
    rubrique: 'surveiller',
    quoi: 'Un accord gourmand peu sucré, lacté et poudré, apparaît dans quelques lancements coréens.',
    pourquoi:
      "Prometteur pour le parfum fin, mais trop peu de sources pour le proposer à un client aujourd'hui.",
    photo: 'photos/white-flower.jpg',
    pos: '55% 45%',
    phrase:
      'Un accord gourmand peu sucré, lacté et poudré, repéré sur quelques lancements coréens. Prometteur, mais trop peu de sources pour le proposer à vos clients.',
    notes: 'lacté, poudré, riz, vanille légère',
    origine: 'Corée du Sud',
    cible: 'France',
    stade: 'Émergence',
    etape: 'encore dans les maisons de niche',
    tds: {
      score: 65,
      lecture: 'Tendance émergente',
      criteres: [
        ['Persistance dans le temps', 70],
        ['Régularité de croissance', 72],
        ['Diversité des sources', 50],
        ['Diffusion géographique et catégorielle', 62],
        ['Adoption précoce crédible', 66],
      ],
      penalite: 0,
    },
    confiance: {
      score: 41,
      details: [
        '3 types de sources sur 8',
        '14 mois d’historique',
        'mise à jour il y a 21 jours',
        '30 % des signaux sur le marché visé',
        '2 cas comparables',
      ],
    },
    signaux: 26,
    sources: [
      {
        texte:
          'Brume corporelle à la note de riz, lancée par une maison coréenne de niche',
        type: 'Lancements produits',
        marche: 'Corée du Sud',
        date: 'oct. 2026',
      },
      {
        texte:
          'Note de riz citée dans un dossier de tendances gourmandes d’une revue professionnelle',
        type: 'Presse professionnelle',
        marche: 'Corée du Sud',
        date: 'nov. 2026',
      },
    ],
    fenetre: { min: 12, max: 26, cas: 2, confiance: 'faible' },
    matching: [],
  },
  hojicha: {
    id: 'hojicha',
    nom: 'Hojicha, le thé vert torréfié',
    secteur: 'food',
    rubrique: 'ailleurs',
    quoi: 'Le thé vert torréfié japonais gagne les boissons et les desserts en France.',
    pourquoi:
      'Ses notes torréfiées, de noisette et de bois doux peuvent inspirer un accord boisé et gourmand : une idée neuve à soumettre à un parfumeur.',
    photo: 'photos/dew-leaf.jpg',
    pos: '50% 60%',
    phrase:
      'Ce thé japonais torréfié gagne les boissons et les desserts en France. Ses notes torréfiées, de noisette et de bois doux pourraient inspirer un accord boisé et gourmand.',
    notes: 'torréfié, noisette, boisé doux',
    origine: 'Japon',
    cible: 'France',
    stade: 'Émergence',
    etape: 'des réseaux sociaux vers les cartes de restaurants',
    tds: {
      score: 63,
      lecture: 'Tendance émergente',
      criteres: [
        ['Persistance dans le temps', 62],
        ['Régularité de croissance', 72],
        ['Diversité des sources', 67],
        ['Diffusion géographique et catégorielle', 48],
        ['Adoption précoce crédible', 58],
      ],
      penalite: 0,
    },
    confiance: {
      score: 61,
      details: [
        '4 types de sources sur 8',
        '24 mois d’historique',
        'mise à jour il y a 4 jours',
        '40 % des signaux sur le marché visé',
        '4 cas comparables',
      ],
    },
    signaux: 46,
    sources: [
      {
        texte: 'Recettes de latte torréfié en hausse sur les plateformes vidéo',
        type: 'Réseaux sociaux',
        marche: 'France',
        date: 'nov. 2026',
      },
      {
        texte:
          'Desserts glacés à la hojicha lancés par une enseigne de pâtisserie',
        type: 'Lancements produits',
        marche: 'France',
        date: 'oct. 2026',
      },
    ],
    fenetre: { min: 18, max: 30, cas: 4, confiance: 'faible' },
    matching: [],
  },
};

// Les tendances ajoutées (éditions Food & Beverage et Beauty, vue macro du tableau de bord)
// ne remplacent jamais une tendance déjà définie.
export const TENDANCES: Record<string, Tendance> = { ...BASE };
for (const [id, t] of Object.entries(
  plus as unknown as Record<string, Tendance>,
))
  if (!TENDANCES[id]) TENDANCES[id] = t;

export const RUBRIQUES: Record<Rubrique, string> = {
  proposer: 'À proposer maintenant',
  surveiller: 'À surveiller',
  ailleurs: 'Trouvaille hors de votre domaine',
};

export const RYTHMES: Record<Rythme, { label: string; prochaine: string }> = {
  hebdo: { label: 'Toutes les semaines', prochaine: 'mardi 8 décembre' },
  quinzaine: {
    label: 'Toutes les deux semaines',
    prochaine: 'mardi 15 décembre',
  },
  mois: { label: 'Tous les mois', prochaine: 'mardi 29 décembre' },
};

export const VERDICTS: Record<
  Verdict,
  { label: string; phrase: string; classe: string }
> = {
  go: { label: 'GO', phrase: 'Le temps de créer avant le pic', classe: 'go' },
  urgence: {
    label: 'Urgence',
    phrase: 'Marge courte : lancer le brief maintenant',
    classe: 'urgence',
  },
  trop_tard: {
    label: 'Trop tard',
    phrase: 'Le cycle dépasse le délai estimé',
    classe: 'tard',
  },
  surveiller: {
    label: 'À surveiller',
    phrase: 'Fenêtre non estimée : le modèle data manque de cas comparables',
    classe: 'aucun',
  },
};

// Les photos de la maquette sont servies depuis public/assets.
export const photo = (t: Tendance) =>
  `${import.meta.env.BASE_URL}${t.photo.replace(/^photos\//, 'assets/')}`;
