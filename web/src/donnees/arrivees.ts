// Arrivée estimée pays par pays, jeu de démonstration de la maquette (mode maquette seulement).
// Un intervalle demande au moins 2 cas comparables ; en dessous, « arrivée non estimée ».
export type Arrivee = {
  min?: number;
  max?: number;
  cas: number;
  confiance?: string;
};
const d = (
  min: number,
  max: number,
  cas: number,
  confiance: string,
): Arrivee => ({
  min,
  max,
  cas,
  confiance,
});
const peu = (cas: number): Arrivee => ({ cas });

export const ARRIVEES: Record<string, Record<string, Arrivee>> = {
  osmanthus: {
    BE: d(11, 20, 4, 'faible'),
    DE: d(14, 24, 5, 'moyenne'),
    IT: peu(1),
    ES: d(12, 21, 4, 'faible'),
    GB: d(9, 17, 6, 'moyenne'),
    NL: d(13, 22, 3, 'faible'),
    CH: peu(1),
  },
  'lait-de-riz': {
    BE: peu(1),
    DE: peu(1),
    IT: peu(0),
    ES: peu(1),
    GB: d(12, 28, 2, 'faible'),
    NL: peu(0),
    CH: peu(0),
  },
  hojicha: {
    BE: d(20, 32, 2, 'faible'),
    DE: d(22, 34, 2, 'faible'),
    IT: peu(1),
    ES: peu(1),
    GB: d(16, 28, 3, 'faible'),
    NL: d(20, 32, 2, 'faible'),
    CH: peu(1),
  },
  yuzu: {
    BE: d(9, 16, 6, 'moyenne'),
    DE: d(12, 20, 6, 'moyenne'),
    IT: d(11, 18, 4, 'faible'),
    ES: d(10, 17, 5, 'moyenne'),
    GB: d(7, 13, 7, 'moyenne'),
    NL: d(11, 18, 4, 'faible'),
    CH: d(12, 20, 2, 'faible'),
  },
  tremella: {
    BE: d(15, 24, 3, 'faible'),
    DE: d(18, 28, 4, 'faible'),
    IT: d(17, 26, 3, 'faible'),
    ES: d(16, 25, 3, 'faible'),
    GB: d(13, 21, 5, 'moyenne'),
    NL: d(17, 26, 2, 'faible'),
    CH: peu(1),
  },
  centella: {
    BE: d(7, 13, 7, 'moyenne'),
    DE: d(10, 17, 7, 'moyenne'),
    IT: d(9, 16, 6, 'moyenne'),
    ES: d(8, 14, 6, 'moyenne'),
    GB: d(5, 10, 8, 'forte'),
    NL: d(9, 15, 5, 'moyenne'),
    CH: d(11, 18, 3, 'faible'),
  },
  'black-garlic': {
    BE: d(13, 22, 3, 'faible'),
    DE: d(15, 24, 4, 'faible'),
    IT: peu(1),
    ES: d(14, 23, 3, 'faible'),
    GB: d(11, 19, 5, 'moyenne'),
    NL: d(14, 23, 3, 'faible'),
    CH: peu(1),
  },
  'matcha-sale': {
    BE: d(15, 24, 4, 'faible'),
    DE: d(18, 27, 5, 'moyenne'),
    IT: d(16, 25, 4, 'faible'),
    ES: d(15, 24, 4, 'faible'),
    GB: d(13, 21, 6, 'moyenne'),
    NL: d(16, 25, 3, 'faible'),
    CH: d(18, 28, 2, 'faible'),
  },
};
