// Mesure d'audience anonyme : compteurs par jour (pages vues, actions importantes).
// Aucun identifiant, aucune adresse IP, aucun nom : seulement des nombres dans statistiques/<AAAA-MM-JJ>.
// Listes fermées : rien d'autre ne peut être écrit. Lecture réservée à l'équipe (equipeStats).
import { onCall } from 'firebase-functions/v2/https';
import { APPEL, db, FieldValue } from './commun';
import { membreEquipe } from './equipe';

export const EVENEMENTS = ['visite', 'ajout_panier', 'livraison_cochee', 'reservation', 'connexion', 'inscription_pecheur', 'inscription_pro', 'recherche',
  'filtre_espece', 'suivre_pecheur', 'poisson_prefere', 'precommande', 'partage', 'installer', 'aide', 'aide_equipe'];
export const PAGES = ['accueil', 'etal', 'panier', 'bon', 'carte', 'precommande', 'mes-bons', 'messages', 'connexion', 'compte', 'pecheurs', 'initiation',
  'sortie', 'pecheur', 'legal', 'aide', 'autre'];

const jourMartinique = (t = Date.now()) => new Date(t - 4 * 3600_000).toISOString().slice(0, 10);

export function compteurs(brut: unknown) {
  const liste = Array.isArray(brut) ? brut.slice(0, 20) : [];
  const e: Record<string, FirebaseFirestore.FieldValue> = {}, p: Record<string, FirebaseFirestore.FieldValue> = {};
  const n: Record<string, number> = {}, q: Record<string, number> = {};
  for (const x of liste) {
    const m = (x ?? {}) as { e?: unknown; p?: unknown };
    if (m.e === 'page' && typeof m.p === 'string' && PAGES.includes(m.p)) q[m.p] = (q[m.p] ?? 0) + 1;
    else if (typeof m.e === 'string' && EVENEMENTS.includes(m.e)) n[m.e] = (n[m.e] ?? 0) + 1;
  }
  for (const [k, v] of Object.entries(n)) e[k] = FieldValue.increment(v);
  for (const [k, v] of Object.entries(q)) p[k] = FieldValue.increment(v);
  return { e, p, vide: !Object.keys(n).length && !Object.keys(q).length };
}

export const mesurer = onCall(APPEL, async (req) => {
  const c = compteurs((req.data as { mesures?: unknown })?.mesures);
  if (c.vide) return { ok: true };
  await db.doc('statistiques/' + jourMartinique()).set({ e: c.e, p: c.p }, { merge: true });
  return { ok: true };
});

export const equipeStats = onCall(APPEL, async (req) => {
  await membreEquipe(req);
  const debut = jourMartinique(Date.now() - 30 * 86400_000);
  const q = await db.collection('statistiques').where('__name__', '>=', db.doc('statistiques/' + debut)).limit(40).get();
  return { jours: q.docs.map((d) => ({ jour: d.id, e: d.data().e ?? {}, p: d.data().p ?? {} })) };
});
