import { Platform } from 'react-native';
// Identité « Marine et gris » (voir CLAUDE.md). Le gris d'accent est provisoire.
export const couleurs = {
  fond: '#ffffff',
  texte: '#111111',
  gris: '#62625d',
  grisClair: '#85857f',
  doux: '#f3f3f1',
  ligne: '#e5e5e2',
  marine: '#12355b', // logo, boutons d'action, sélections
  surMarine: '#ffffff',
  accent: '#e5e5e2', // prix, créneau, repères « moins d'1 h »
  accentPale: '#f3f3f1',
  surAccent: '#111111',
  vert: '#12805c',
  alerte: '#c2410c',
};

// Sur le web, une police de secours (celle du téléphone) si la police du site ne peut pas se charger
// (réseau lent, mode Isolement de l'iPhone, bloqueur…) : jamais l'écriture « à l'ancienne » (Times).
const secours = (nom: string, logo = false) => Platform.OS === 'web'
  ? nom + (logo ? ', Impact, "Arial Narrow", sans-serif' : ', -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif')
  : nom;
export const polices = {
  logo: secours('BebasNeue_400Regular', true),
  normal: secours('Figtree_500Medium'),
  gras: secours('Figtree_700Bold'),
  tresGras: secours('Figtree_800ExtraBold'),
};

export const rayon = { s: 8, m: 12, l: 16, pilule: 999 };
