// Questions confiées à l'équipe depuis Tonton Mano, et réponses de l'équipe dans le chat.
// Le téléphone garde le numéro de chaque question et son jeton secret (pas besoin de compte).
// Mode réel : fonctions serveur aideOuvrir / aideSuivre / aideEcrire / equipeAide / equipeAideRepondre.
// Mode démo : tout reste dans ce navigateur, pour essayer les deux côtés (chat et Espace équipe).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as B from './services/backend';
import { MODE_DEMO } from './store';

export type MessageFil = { de: 'visiteur' | 'equipe'; texte: string; le: string; par?: string };
export type Fil = { id: string; statut: 'ouverte' | 'repondue' | 'close'; question: string; messages: MessageFil[] };
export type FilEquipe = Fil & { email: string; echange: string[]; creeLe: string | null; majLe: string | null };
type Cle = { id: string; jeton: string; vus: number };

const CLES = 'peche-connect-aide-fils';
const DEMO = 'peche-connect-aide-demo';
const lire = async <T,>(cle: string, defaut: T): Promise<T> => { try { return JSON.parse((await AsyncStorage.getItem(cle)) ?? '') as T; } catch { return defaut; } };
const ecrire = (cle: string, v: unknown) => AsyncStorage.setItem(cle, JSON.stringify(v)).catch(() => {});
const maintenant = () => new Date().toISOString();

// ---- Démo : une petite base dans le navigateur ----
const demo = () => lire<FilEquipe[]>(DEMO, []);
async function demoModifier(id: string, f: (x: FilEquipe) => FilEquipe) { await ecrire(DEMO, (await demo()).map((x) => (x.id === id ? f(x) : x))); }

// ---- Côté visiteur ----
export async function ouvrirFil(email: string, question: string, echange: string[]): Promise<string> {
  let r: { id: string; jeton: string };
  if (MODE_DEMO) {
    r = { id: Math.random().toString(36).slice(2, 12) + Date.now().toString(36), jeton: 'demo' };
    await ecrire(DEMO, [...(await demo()), { id: r.id, email, question, echange, statut: 'ouverte', creeLe: maintenant(), majLe: maintenant(), messages: [{ de: 'visiteur', texte: question, le: maintenant() }] }]);
  } else r = await B.fonctionPublique('aideOuvrir', { email, question, echange }) as { id: string; jeton: string };
  await ecrire(CLES, [...(await lire<Cle[]>(CLES, [])), { id: r.id, jeton: r.jeton, vus: 1 }].slice(-10));
  return r.id;
}

// Mes questions, avec les réponses de l'équipe (les plus anciennes d'abord) et le nombre de messages déjà vus
export async function mesFils(): Promise<{ fils: Fil[]; vus: Record<string, number> }> {
  const cles = await lire<Cle[]>(CLES, []);
  if (!cles.length) return { fils: [], vus: {} };
  const vus = Object.fromEntries(cles.map((c) => [c.id, c.vus]));
  if (MODE_DEMO) { const d = await demo(); return { fils: cles.map((c) => d.find((x) => x.id === c.id)).filter((x): x is FilEquipe => !!x), vus }; }
  const r = await B.fonctionPublique('aideSuivre', { fils: cles.map(({ id, jeton }) => ({ id, jeton })) }) as { fils: Fil[] };
  return { fils: r.fils, vus };
}

export async function marquerVus(fils: Fil[]) {
  const cles = await lire<Cle[]>(CLES, []);
  await ecrire(CLES, cles.map((c) => { const f = fils.find((x) => x.id === c.id); return f ? { ...c, vus: f.messages.length } : c; }));
}

// Une réponse de l'équipe pas encore lue ? (pastille sur le bouton « Une question ? »)
export async function reponseNonLue() {
  try { const { fils, vus } = await mesFils(); return fils.some((f) => f.messages.length > (vus[f.id] ?? 0) && f.messages[f.messages.length - 1].de === 'equipe'); } catch { return false; }
}

export async function ecrireFil(id: string, texte: string) {
  if (MODE_DEMO) return demoModifier(id, (x) => ({ ...x, statut: 'ouverte', majLe: maintenant(), messages: [...x.messages, { de: 'visiteur', texte, le: maintenant() }] }));
  const c = (await lire<Cle[]>(CLES, [])).find((x) => x.id === id);
  if (!c) throw new Error('Question introuvable sur ce téléphone.');
  await B.fonctionPublique('aideEcrire', { id, jeton: c.jeton, texte });
}

// ---- Côté équipe ----
export async function filsEquipe(): Promise<FilEquipe[]> {
  if (MODE_DEMO) { const d = [...(await demo())].reverse(); return [...d.filter((x) => x.statut === 'ouverte'), ...d.filter((x) => x.statut !== 'ouverte')]; }
  return ((await B.fonctionPublique('equipeAide', {})) as { fils: FilEquipe[] }).fils;
}
export async function repondreFil(id: string, texte: string) {
  if (MODE_DEMO) return demoModifier(id, (x) => ({ ...x, statut: 'repondue', majLe: maintenant(), messages: [...x.messages, { de: 'equipe', texte, le: maintenant() }] }));
  await B.fonctionPublique('equipeAideRepondre', { id, texte });
}
export async function cloreFil(id: string) {
  if (MODE_DEMO) return demoModifier(id, (x) => ({ ...x, statut: 'close', majLe: maintenant() }));
  await B.fonctionPublique('equipeAideRepondre', { id, clore: true });
}
