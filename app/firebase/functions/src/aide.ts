// Questions posées à Tonton Mano que l'équipe traite elle-même, et ses réponses dans le chat du visiteur.
// Pas de compte nécessaire : le visiteur garde sur son téléphone le numéro de sa question et un jeton secret
// (seule l'empreinte SHA-256 du jeton est en base). Tout passe par ces fonctions : collection « aide » fermée aux règles.
// aide/<id> : { email, question, echange[], statut: 'ouverte' | 'repondue' | 'close', creeLe, majLe, jetonHash,
//               messages: [{ de: 'visiteur' | 'equipe', texte, le, par? }] }
import { createHash, randomBytes } from 'node:crypto';
import { onCall, type CallableRequest } from 'firebase-functions/v2/https';
import { APPEL, db, erreur, FieldValue, limiter } from './commun';
import { membreEquipe } from './equipe';

const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const texte = (x: unknown, max: number) => String(x ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const date = (x: unknown) => (x as { toDate?: () => Date })?.toDate?.()?.toISOString() ?? (typeof x === 'string' ? x : null);
const MAX_MESSAGES = 60;

type Message = { de: 'visiteur' | 'equipe'; texte: string; le: string; par?: string };

// Cadence par appareil sans garder l'adresse IP : seulement une empreinte courte
const appareil = (req: CallableRequest) => 'ip_' + hash(String(req.rawRequest?.ip ?? 'inconnu')).slice(0, 20);

async function filDuVisiteur(id: unknown, jeton: unknown) {
  const i = String(id ?? ''), j = String(jeton ?? '');
  if (!/^[A-Za-z0-9]{20}$/.test(i) || !/^[a-f0-9]{48}$/.test(j)) throw erreur('not-found', 'Question introuvable.');
  const ref = db.doc('aide/' + i);
  const s = await ref.get();
  if (!s.exists || s.data()?.jetonHash !== hash(j)) throw erreur('not-found', 'Question introuvable.');
  return { ref, d: s.data()! };
}

const pourVisiteur = (id: string, d: FirebaseFirestore.DocumentData) => ({
  id, statut: d.statut as string, question: d.question as string,
  messages: ((d.messages ?? []) as Message[]).map((m) => ({ de: m.de, texte: m.texte, le: m.le })),
});

// Le visiteur confie sa question à l'équipe
export const aideOuvrir = onCall(APPEL, async (req) => {
  const d = (req.data ?? {}) as { email?: unknown; question?: unknown; echange?: unknown };
  const email = texte(d.email, 254).toLowerCase(), question = texte(d.question, 1500);
  if (!EMAIL.test(email)) throw erreur('invalid-argument', 'Adresse e-mail à vérifier.');
  if (question.length < 3) throw erreur('invalid-argument', 'Question trop courte.');
  await limiter(appareil(req), 'aide', 10);
  const echange = Array.isArray(d.echange) ? d.echange.slice(-8).map((l) => texte(l, 400)) : [];
  const jeton = randomBytes(24).toString('hex');
  const ref = db.collection('aide').doc();
  const le = new Date().toISOString();
  await ref.set({
    email, question, echange, statut: 'ouverte', jetonHash: hash(jeton), uid: req.auth?.uid ?? null,
    messages: [{ de: 'visiteur', texte: question, le }],
    creeLe: FieldValue.serverTimestamp(), majLe: FieldValue.serverTimestamp(),
  });
  return { id: ref.id, jeton };
});

// Le visiteur relit sa conversation (réponses de l'équipe)
export const aideSuivre = onCall(APPEL, async (req) => {
  const d = (req.data ?? {}) as { fils?: unknown };
  const fils = Array.isArray(d.fils) ? d.fils.slice(0, 10) : [];
  await limiter(appareil(req), 'aide_suivre', 240);
  const res = [];
  for (const f of fils) {
    try { const { ref, d: x } = await filDuVisiteur((f as { id?: unknown })?.id, (f as { jeton?: unknown })?.jeton); res.push(pourVisiteur(ref.id, x)); } catch { /* question effacée */ }
  }
  return { fils: res };
});

// Le visiteur répond à l'équipe dans la même conversation
export const aideEcrire = onCall(APPEL, async (req) => {
  const d = (req.data ?? {}) as { id?: unknown; jeton?: unknown; texte?: unknown };
  const t = texte(d.texte, 1500);
  if (t.length < 1) throw erreur('invalid-argument', 'Message vide.');
  await limiter(appareil(req), 'aide', 10);
  const { ref, d: x } = await filDuVisiteur(d.id, d.jeton);
  if (x.statut === 'close' || (x.messages ?? []).length >= MAX_MESSAGES) throw erreur('failed-precondition', 'Cette conversation est terminée : posez une nouvelle question.');
  await ref.update({ messages: FieldValue.arrayUnion({ de: 'visiteur', texte: t, le: new Date().toISOString() }), statut: 'ouverte', majLe: FieldValue.serverTimestamp() });
  return { ok: true };
});

// Équipe : les questions des 30 derniers jours, les ouvertes d'abord
export const equipeAide = onCall(APPEL, async (req) => {
  await membreEquipe(req);
  const q = await db.collection('aide').orderBy('majLe', 'desc').limit(60).get();
  const fils = q.docs.map((s) => {
    const x = s.data();
    return { id: s.id, email: x.email as string, question: x.question as string, statut: x.statut as string, echange: (x.echange ?? []) as string[],
      creeLe: date(x.creeLe), majLe: date(x.majLe), messages: (x.messages ?? []) as Message[] };
  });
  return { fils: [...fils.filter((f) => f.statut === 'ouverte'), ...fils.filter((f) => f.statut !== 'ouverte')] };
});

// Équipe : répondre (le visiteur voit la réponse dans son chat), ou clore
export const equipeAideRepondre = onCall(APPEL, async (req) => {
  const { email } = await membreEquipe(req);
  const d = (req.data ?? {}) as { id?: unknown; texte?: unknown; clore?: unknown };
  const id = String(d.id ?? '');
  if (!/^[A-Za-z0-9]{20}$/.test(id)) throw erreur('invalid-argument', 'Question inconnue.');
  const ref = db.doc('aide/' + id);
  const s = await ref.get();
  if (!s.exists) throw erreur('not-found', 'Question introuvable.');
  if (d.clore === true) { await ref.update({ statut: 'close', majLe: FieldValue.serverTimestamp() }); return { ok: true }; }
  const t = texte(d.texte, 2000);
  if (t.length < 1) throw erreur('invalid-argument', 'Réponse vide.');
  if ((s.data()?.messages ?? []).length >= MAX_MESSAGES) throw erreur('failed-precondition', 'Conversation trop longue : répondez par e-mail.');
  await ref.update({
    messages: FieldValue.arrayUnion({ de: 'equipe', texte: t, le: new Date().toISOString(), par: email }),
    statut: 'repondue', majLe: FieldValue.serverTimestamp(),
  });
  return { ok: true };
});
