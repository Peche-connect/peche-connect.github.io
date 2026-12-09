// Formats français : 14,00 €, 2,5 kg, 12 h 30
export const euro = (n: number) => n.toFixed(2).replace('.', ',') + ' €';
export const kg = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',') + ' kg';
export const heure = (m: number) => {
  const h = Math.floor(m / 60), mn = m % 60;
  return h + ' h' + (mn ? ' ' + String(mn).padStart(2, '0') : '');
};
export const maintenant = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

// Distance « à vol d'oiseau » majorée pour approcher la route
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, r = Math.PI / 180;
  const dp = (b.lat - a.lat) * r, dl = (b.lon - a.lon) * r;
  const x = Math.sin(dp / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dl / 2) ** 2;
  return Math.max(1, Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 1.3));
}

// Montants : mêmes règles que le serveur (firebase/functions/src/regles.ts)
export const FRAIS_SERVICE = 0.9;
export const MARGE_EMPREINTE = 0.1; // on bloque 10 % de plus que l'estimation
// Livraison par chauffeur (pros) : montants provisoires, à fixer
export const LIVRAISON_MIN_KG = 10;
export const FRAIS_LIVRAISON = 15;

export const TVA_PRODUITS_MER = 0.021; // taux réduit Martinique : à confirmer avec un comptable
export const detailTva = (ttc: number) => { const ht = Math.round((ttc / (1 + TVA_PRODUITS_MER)) * 100) / 100; return { ht, tva: Math.round((ttc - ht) * 100) / 100, ttc }; };

// Précommandes : jour choisi (« Aujourd’hui », « Demain » ou AAAA-MM-JJ), heure de Martinique (UTC−4)
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const jourIso = (decalage = 0) => new Date(Date.now() - 4 * 3600e3 + decalage * 86400e3).toISOString().slice(0, 10);
export function nomJour(pour: string) {
  if (pour === 'Aujourd’hui' || pour === jourIso(0)) return 'Aujourd’hui';
  if (pour === 'Demain' || pour === jourIso(1)) return 'Demain';
  const d = new Date(pour + 'T12:00:00Z'); if (Number.isNaN(d.getTime())) return pour;
  const j = JOURS[d.getUTCDay()];
  return j.charAt(0).toUpperCase() + j.slice(1) + ' ' + pour.slice(8, 10) + '/' + pour.slice(5, 7);
}
export const creneauPrecommande = (pour: string) => { const n = nomJour(pour); return n === 'Demain' ? 'Demain matin' : n === 'Aujourd’hui' ? n : 'Le ' + n.toLowerCase(); };
