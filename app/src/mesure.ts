// Mesure d'audience anonyme, sans cookie ni identifiant : on compte seulement combien de fois
// chaque page est vue et chaque action importante est faite, par jour (aucun nom, aucune adresse IP gardée).
// Exemptée de consentement selon les règles de la CNIL (statistiques anonymes, usage interne).
import { Platform } from 'react-native';
import { fonctionPublique } from './services/backend';

const DEMO = !(process.env.EXPO_PUBLIC_FIREBASE_API_KEY && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID);

export const EVENEMENTS = {
  visite: 'Visites',
  ajout_panier: 'Ajouts au panier',
  livraison_cochee: 'Livraison cochée',
  reservation: 'Réservations',
  connexion: 'Connexions',
  inscription_pecheur: 'Inscriptions pêcheur',
  inscription_pro: 'Inscriptions pro',
  recherche: 'Recherches',
  filtre_espece: 'Filtres par poisson',
  suivre_pecheur: 'Pêcheurs suivis',
  poisson_prefere: 'Poissons préférés cochés',
  precommande: 'Précommandes',
  partage: 'Partages d’un étal',
  installer: 'Appli installée',
  aide: 'Aide ouverte',
  aide_equipe: 'Questions envoyées à l’équipe',
} as const;
export type Evenement = keyof typeof EVENEMENTS;

export const PAGES = {
  accueil: 'Accueil', etal: 'Étal d’un pêcheur', panier: 'Panier', bon: 'Bon de retrait', carte: 'Carte',
  precommande: 'Précommande', 'mes-bons': 'Mes bons', messages: 'Messages', connexion: 'Connexion',
  compte: 'Mon compte', pecheurs: 'Devenir pêcheur', initiation: 'Initiation', sortie: 'En mer',
  pecheur: 'Espace pêcheur', legal: 'Pages légales', aide: 'Aide', autre: 'Autres pages',
} as const;
export type Page = keyof typeof PAGES;

// « /etal/jm » → « etal », « /(client)/bons » → « mes-bons »
export function nomPage(chemin: string): Page {
  const p = chemin.replace(/\/\([a-z]+\)/g, '').split('?')[0];
  const premier = p.split('/').filter(Boolean)[0] ?? '';
  if (!premier) return 'accueil';
  const table: Record<string, Page> = { etal: 'etal', panier: 'panier', bon: 'bon', carte: 'carte', besoins: 'precommande', bons: 'mes-bons', messages: 'messages', chat: 'messages',
    connexion: 'connexion', compte: 'compte', pecheurs: 'pecheurs', initiation: 'initiation', initiations: 'initiation', sortie: 'sortie', legal: 'legal', aide: 'aide',
    arrivage: 'pecheur', reservations: 'pecheur', ventes: 'pecheur', pesee: 'pecheur', 'besoins-pros': 'pecheur' };
  return table[premier] ?? 'autre';
}

type Mesure = { e: string; p?: string };
let file: Mesure[] = [];
let minuteur: ReturnType<typeof setTimeout> | null = null;

// Démo : les compteurs restent sur cet appareil (pour voir le tableau se remplir)
const CLE_DEMO = 'peche-connect-mesures-demo';
export type JourMesures = { jour: string; e: Record<string, number>; p: Record<string, number> };
export function mesuresDemo(): JourMesures[] {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(CLE_DEMO) || '[]'); } catch { return []; }
}
function compterDemo(m: Mesure[]) {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  const jours = mesuresDemo(); const jour = new Date().toISOString().slice(0, 10);
  let j = jours.find((x) => x.jour === jour); if (!j) { j = { jour, e: {}, p: {} }; jours.push(j); }
  for (const x of m) { if (x.e === 'page' && x.p) j.p[x.p] = (j.p[x.p] ?? 0) + 1; else j.e[x.e] = (j.e[x.e] ?? 0) + 1; }
  localStorage.setItem(CLE_DEMO, JSON.stringify(jours.slice(-60)));
}

function envoyer() {
  minuteur = null;
  const lot = file.splice(0, 20);
  if (!lot.length) return;
  if (DEMO) compterDemo(lot);
  else fonctionPublique('mesurer', { mesures: lot }).catch(() => { /* une mesure perdue n'est pas grave */ });
  if (file.length) minuteur = setTimeout(envoyer, 1000);
}

export function mesurer(e: Evenement | 'page', p?: Page) {
  file.push(p ? { e, p } : { e });
  if (!minuteur) minuteur = setTimeout(envoyer, 2000); // regroupées : un seul envoi pour plusieurs clics
}

// Page fermée ou changée : on envoie tout de suite ce qui attend
if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('pagehide', () => { if (minuteur) { clearTimeout(minuteur); envoyer(); } });
