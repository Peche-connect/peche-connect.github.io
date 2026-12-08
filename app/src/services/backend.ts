// Liaison avec le serveur Firebase (connexion, base Firestore, fichiers, fonctions serveur Stripe).
// Utilisé seulement en mode réel, c'est-à-dire quand les clés EXPO_PUBLIC_FIREBASE_* sont renseignées
// (voir .env.example). Ces clés sont publiques par nature : la sécurité vient des règles d'accès
// (app/firebase/firestore.rules et storage.rules) et des fonctions serveur. Aucune clé secrète ici.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator, getAuth, GoogleAuthProvider, initializeAuth, isSignInWithEmailLink, OAuthProvider, onAuthStateChanged,
  sendSignInLinkToEmail, signInWithCredential, signInWithEmailLink, signInWithPopup, signInWithRedirect, signOut, type Auth, type User,
} from 'firebase/auth';
import {
  addDoc, arrayRemove, arrayUnion, collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, onSnapshot, orderBy,
  limit, query, serverTimestamp, Timestamp, updateDoc, where, type Firestore, type Unsubscribe,
} from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable, type Functions } from 'firebase/functions';
import { connectStorageEmulator, getBlob, getStorage, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';
import { Platform } from 'react-native';
import { activerAppCheck } from './appcheck';
import * as N from './natif';
import { normaliserProduit } from '../formats';
import type { Avis, Bon, Conversation, Precommande, Sortie, Demande, Etal, EtapeSuivi, InfosPro, LignePanier, Message, Produit, Session } from '../types';

const CONFIG = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};
const EMULATEUR = process.env.EXPO_PUBLIC_FIREBASE_EMULATEUR ?? ''; // tests automatiques : « 127.0.0.1 »
const SITE = (process.env.EXPO_PUBLIC_SITE_URL ?? 'https://peche-connect.fr').replace(/\/$/, '');
export const CONNEXION_GOOGLE = process.env.EXPO_PUBLIC_CONNEXION_GOOGLE !== '0';
// Apple : sur le site si activé ; dans l'appli iPhone, toujours (règle de l'App Store dès qu'on propose Google)
export const CONNEXION_APPLE = process.env.EXPO_PUBLIC_CONNEXION_APPLE === '1' || Platform.OS === 'ios';
export const CONNEXION_EMAIL = process.env.EXPO_PUBLIC_CONNEXION_EMAIL !== '0';

let _auth: Auth, _db: Firestore, _fn: Functions, _st: FirebaseStorage;
function init() {
  if (_db) return;
  const app = getApps().length ? getApp() : initializeApp(CONFIG);
  if (Platform.OS === 'web') _auth = getAuth(app);
  else {
    // appli installée : la session est gardée dans le téléphone
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { getReactNativePersistence } = require('firebase/auth') as { getReactNativePersistence: (s: unknown) => never };
    _auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  }
  _auth.languageCode = 'fr';
  _db = getFirestore(app);
  _fn = getFunctions(app, 'europe-west9');
  _st = getStorage(app);
  // Anti-robots (App Check) : prouve au serveur que l'appel vient bien du site ou de l'appli officiels
  if (!EMULATEUR) activerAppCheck(app);
  if (EMULATEUR) {
    connectAuthEmulator(_auth, 'http://' + EMULATEUR + ':9099', { disableWarnings: true });
    connectFirestoreEmulator(_db, EMULATEUR, 8080);
    connectFunctionsEmulator(_fn, EMULATEUR, 5001);
    connectStorageEmulator(_st, EMULATEUR, 9199);
  }
}
const auth = () => (init(), _auth);
const db = () => (init(), _db);

// reseau = la requête n'a pas pu partir ou arriver (réseau faible au port) : on peut la refaire plus tard
export class ErreurServeur extends Error { reseau = false; }
const MESSAGES: Record<string, string> = {
  'permission-denied': 'Action non autorisée.', unauthenticated: 'Session expirée, reconnectez-vous.', unavailable: 'Pas de connexion au serveur. Vérifiez votre réseau puis réessayez.',
  'auth/network-request-failed': 'Pas de connexion au serveur. Vérifiez votre réseau puis réessayez.', 'auth/invalid-action-code': 'Ce lien de connexion a expiré ou a déjà servi. Demandez-en un nouveau.',
  'auth/invalid-email': 'Adresse e-mail invalide.', 'auth/popup-closed-by-user': 'Connexion annulée.', 'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
};
function lisible(e: unknown): ErreurServeur {
  const x = e as { code?: string; message?: string };
  const code = String(x?.code ?? '').replace(/^functions\//, '');
  // les fonctions serveur renvoient déjà un message en français
  if (x?.code?.startsWith('functions/') && !['internal', 'unavailable', 'unauthenticated'].includes(code) && x.message) return new ErreurServeur(x.message);
  const r = new ErreurServeur(MESSAGES[code] ?? MESSAGES[x?.code ?? ''] ?? 'Erreur du serveur, réessayez dans un instant.');
  r.reseau = ['unavailable', 'deadline-exceeded', 'internal', 'auth/network-request-failed', 'storage/retry-limit-exceeded', 'storage/unknown'].includes(code)
    || (typeof navigator !== 'undefined' && navigator.onLine === false);
  return r;
}
async function fonction<T>(nom: string, data: Record<string, unknown>): Promise<T> {
  init();
  try { return (await httpsCallable<Record<string, unknown>, T>(_fn, nom)(data)).data; } catch (e) { throw lisible(e); }
}
// Mesure d'audience anonyme (src/mesure.ts)
export const fonctionPublique = (nom: string, data: Record<string, unknown>) => fonction(nom, data);
export type JourStats = { jour: string; e: Record<string, number>; p: Record<string, number> };
export const equipeStats = () => fonction<{ jours: JourStats[] }>('equipeStats', {});
async function essai<T>(f: () => Promise<T>): Promise<T> { try { return await f(); } catch (e) { throw e instanceof ErreurServeur ? e : lisible(e); } }

// ───────── Heures : la Martinique est à UTC−4 toute l'année ─────────
const versDate = (d: Date | string | Timestamp | null | undefined) => (!d ? null : d instanceof Timestamp ? d.toDate() : typeof d === 'string' ? new Date(d) : d);
export const minutesMartinique = (d: Date | string | Timestamp | null | undefined) => {
  const x = versDate(d); if (!x) return 0;
  return (((x.getUTCHours() - 4) * 60 + x.getUTCMinutes()) % 1440 + 1440) % 1440;
};
export const maintenantMartinique = () => minutesMartinique(new Date());

// ───────── Connexion : Google, Apple, ou lien reçu par e-mail (gratuits, sans SMS) ─────────
const CLE_EMAIL = 'peche-connect-email-connexion';
export async function connexionGoogle() {
  if (Platform.OS !== 'web') {
    // appli installée : fenêtre Google native, puis le jeton est remis à Firebase
    try { const idToken = await N.jetonGoogle(); await signInWithCredential(auth(), GoogleAuthProvider.credential(idToken)); } catch (e) { throw lisible(e); }
    return;
  }
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  try { await signInWithPopup(auth(), p); } catch (e) {
    if ((e as { code?: string }).code === 'auth/popup-blocked') { await signInWithRedirect(auth(), p); return; }
    throw lisible(e);
  }
}
export async function connexionApple(): Promise<string | undefined> {
  if (Platform.OS !== 'web') {
    // iPhone : « Se connecter avec Apple » natif ; Apple ne donne le prénom qu'à la toute première connexion
    try {
      const a = await N.jetonApple();
      await signInWithCredential(auth(), new OAuthProvider('apple.com').credential({ idToken: a.idToken, rawNonce: a.nonce }));
      return a.prenom;
    } catch (e) { throw lisible(e); }
  }
  const p = new OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: 'fr' });
  try { await signInWithPopup(auth(), p); } catch (e) { throw lisible(e); }
}
export async function envoyerLienEmail(email: string) {
  const adresse = email.trim().toLowerCase();
  await essai(() => sendSignInLinkToEmail(auth(), adresse, { url: (Platform.OS === 'web' ? window.location.origin : SITE) + '/connexion', handleCodeInApp: true }));
  await AsyncStorage.setItem(CLE_EMAIL, adresse);
}
// Au retour du lien reçu par e-mail : connexion automatique (demande l'adresse si autre appareil)
export const estLienEmail = (url: string) => (init(), isSignInWithEmailLink(_auth, url));
export async function terminerLienEmail(url: string, emailSaisi?: string) {
  const email = emailSaisi?.trim().toLowerCase() || (await AsyncStorage.getItem(CLE_EMAIL));
  if (!email) return false;
  await essai(() => signInWithEmailLink(auth(), email, url));
  await AsyncStorage.removeItem(CLE_EMAIL);
  return true;
}
export async function deconnexion() { await N.deconnexionNative(); await signOut(auth()); }
export function surChangementSession(f: (connecte: boolean) => void) {
  return { unsubscribe: onAuthStateChanged(auth(), (u) => f(!!u)) };
}

// ───────── Profil ─────────
async function utilisateur(): Promise<User | null> { await auth().authStateReady(); return _auth.currentUser; }
/** Compte connecté, pour l'afficher (« Connecté avec … »). */
export async function compteConnecte(): Promise<{ email: string; fournisseur: 'google' | 'apple' | 'email' } | null> {
  const u = await utilisateur();
  if (!u) return null;
  const p = u.providerData.map((x) => x.providerId);
  return { email: u.email ?? '', fournisseur: p.includes('google.com') ? 'google' : p.includes('apple.com') ? 'apple' : 'email' };
}
async function droits(rafraichir = false) {
  const u = await utilisateur(); if (!u) return null;
  return (await u.getIdTokenResult(rafraichir)).claims as { role?: string; etalId?: string; verifie?: boolean };
}

export async function chargerSession(): Promise<{ session: Session; profilIncomplet: boolean; uid: string | null }> {
  const u = await utilisateur();
  if (!u) return { session: null, profilIncomplet: false, uid: null };
  const p = (await essai(() => getDoc(doc(db(), 'profils', u.uid)))).data() as { role: string; prenom: string } | undefined;
  if (!p?.prenom) return { session: null, profilIncomplet: true, uid: u.uid };
  const base = { telephone: '', email: u.email ?? undefined, prenom: p.prenom };
  if (p.role === 'pecheur') {
    const c = await droits(true);
    const e = c?.etalId ? (await essai(() => getDoc(doc(db(), 'etals', c.etalId!)))).data() : undefined;
    return { uid: u.uid, profilIncomplet: false, session: { ...base, role: 'pecheur', etalId: c?.etalId, statutPecheur: ['verifie', 'refuse', 'suspendu'].includes(e?.statut) ? e!.statut : 'en_attente', motifStatut: e?.motifStatut ?? undefined, stripePret: !!e?.stripePret } };
  }
  if (p.role === 'pro') {
    const pro = (await essai(() => getDoc(doc(db(), 'pros', u.uid)))).data() as (InfosPro & { adresse: string | null }) | undefined;
    if (!pro) return { session: null, profilIncomplet: true, uid: u.uid };
    return { uid: u.uid, profilIncomplet: false, session: { ...base, role: 'client', pro: { raison: pro.raison, type: pro.type, siret: pro.siret, commune: pro.commune, adresse: pro.adresse ?? undefined } } };
  }
  return { uid: u.uid, profilIncomplet: false, session: { ...base, role: 'client' } };
}

async function choisirRole(data: Record<string, unknown>) {
  await fonction('choisirRole', data);
  await droits(true); // relit les droits (rôle, étal) posés par le serveur
}
export const enregistrerClient = (prenom: string, commune?: string) => choisirRole({ role: 'client', prenom, commune: commune ?? null });
export const enregistrerPro = (prenom: string, pro: InfosPro) => choisirRole({ role: 'pro', prenom, pro: { ...pro, adresse: pro.adresse ?? '' } });
export const inscrirePecheur = (i: { prenom: string; port: string; bateau: string; immatriculation: string; numeroMarin: string }) =>
  choisirRole({ role: 'pecheur', prenom: i.prenom, pecheur: { port: i.port, bateau: i.bateau, immatriculation: i.immatriculation, numeroMarin: i.numeroMarin } });

// ───────── Lecture des données ─────────
type DocEtal = { prenom: string; port: string; note: number; avis: number; bateau: string; photoUrl: string | null; debarqueLe: Timestamp | null; limiteRetrait: number; produits: Etal['produits']; pecheurId: string; livraison?: { zone: string; heure: string | null; frais: number } | null };
const versEtal = (id: string, e: DocEtal, prive?: { lieu?: string; precision?: string }): Etal => ({
  id, pecheur: e.prenom, port: e.port, note: Number(e.note ?? 5), avis: e.avis ?? 0, bateau: e.bateau ?? '', photo: e.photoUrl ?? undefined,
  debarque: e.debarqueLe ? minutesMartinique(e.debarqueLe) : -600, limiteRetrait: e.limiteRetrait ?? 720,
  lieu: prive?.lieu || undefined, precision: prive?.precision || undefined, produits: (e.produits ?? []).map(normaliserProduit),
  livraison: e.livraison ? { zone: e.livraison.zone, heure: e.livraison.heure ?? undefined, frais: Number(e.livraison.frais ?? 0) } : undefined,
});

// Étals visibles ; adresse exacte seulement pour son propre étal et ceux où l'on a un bon payé
export async function chargerEtals(avecAdresse: string[] = []): Promise<Etal[]> {
  const q = await essai(() => getDocs(query(collection(db(), 'etals'), where('statut', '==', 'verifie'), where('stripePret', '==', true))));
  const etals = new Map(q.docs.map((d) => [d.id, d.data() as DocEtal]));
  const c = await droits();
  if (c?.etalId && !etals.has(c.etalId)) { const mien = await getDoc(doc(db(), 'etals', c.etalId)); if (mien.exists()) etals.set(mien.id, mien.data() as DocEtal); }
  const ids = [...new Set([...avecAdresse, ...(c?.etalId ? [c.etalId] : [])])];
  const prives = new Map<string, { lieu?: string; precision?: string }>();
  await Promise.all(ids.map(async (id) => { try { const p = await getDoc(doc(db(), 'etals', id, 'prive', 'infos')); if (p.exists()) prives.set(id, p.data()); } catch { /* pas d'accès */ } }));
  // étals où j'ai un bon mais qui ne sont plus en vitrine (le bon doit rester affichable)
  await Promise.all(avecAdresse.filter((id) => !etals.has(id)).map(async (id) => { try { const d = await getDoc(doc(db(), 'etals', id)); if (d.exists()) etals.set(id, d.data() as DocEtal); } catch { /* étal masqué */ } }));
  return [...etals].map(([id, e]) => versEtal(id, e, prives.get(id)));
}

type DocBon = { code: string; etalId: string; clientId: string | null; clientPrenom: string; pro: InfosPro | null; livraison: { adresse: string; frais: number; par?: 'pecheur' | 'chauffeur'; zone?: string; heure?: string | null } | null; lignes: (Omit<LignePanier, 'produitId'> & { produitId: string | null })[]; creneau: string; statut: string; montantBloque: number; montantPaye: number | null; creeLe: Timestamp | null; facture?: string | null; noteVente?: string | null; avis?: number | null; origine?: Bon['origine']; rembourse?: number };
export async function chargerBons(moi: string): Promise<Bon[]> {
  const c = await droits();
  const qs = [query(collection(db(), 'bons'), where('clientId', '==', moi))];
  if (c?.role === 'pecheur') qs.push(query(collection(db(), 'bons'), where('pecheurId', '==', moi)));
  const docs = (await Promise.all(qs.map((q) => essai(() => getDocs(q))))).flatMap((r) => r.docs.map((d) => d.data() as DocBon));
  const vus = new Set<string>();
  // annulés : montrés seulement s'il y a eu un débit (client absent), pour que le client le voie
  return docs.filter((b) => (b.statut !== 'annule' || Number(b.montantPaye ?? 0) > 0) && !vus.has(b.code) && !!vus.add(b.code))
    .sort((a, b) => (a.creeLe?.toMillis() ?? 0) - (b.creeLe?.toMillis() ?? 0))
    .map((b) => ({
      code: b.code, etalId: b.etalId, client: b.clientId === moi ? 'Vous' : b.clientPrenom, pro: b.pro ?? undefined, livraison: b.livraison ? { ...b.livraison, heure: b.livraison.heure ?? undefined } : undefined,
      lignes: b.lignes.map((l) => ({ ...l, produitId: l.produitId ?? 'commande' })), creneau: b.creneau, montantBloque: Number(b.montantBloque),
      montantPaye: b.montantPaye == null ? undefined : Number(b.montantPaye),
      statut: b.statut === 'retire' || b.statut === 'rembourse' ? 'retire' : b.statut === 'annule' ? 'annule' : b.statut === 'en_attente_paiement' ? 'a_payer' : 'reserve',
      creeLe: minutesMartinique(b.creeLe), date: b.creeLe?.toDate().toISOString(), facture: b.facture ?? undefined, noteVente: b.noteVente ?? undefined, avis: b.avis ?? undefined, origine: b.origine, rembourse: b.rembourse || undefined,
    }));
}

type DocMessage = { auteur: Message['auteur']; texte?: string; position?: Message['position']; audio?: { chemin: string; duree: number }; creeLe: Timestamp | null };
export async function chargerConversations(moi: string): Promise<Record<string, Conversation>> {
  const q = await essai(() => getDocs(query(collection(db(), 'conversations'), where('participants', 'array-contains', moi))));
  const r: Record<string, Conversation> = {};
  await Promise.all(q.docs.map(async (d) => {
    const c = d.data() as { etalId: string; clientId: string; clientPrenom: string; bonCode: string; luClient: boolean; luPecheur: boolean };
    const msgs = await getDocs(query(collection(db(), 'conversations', d.id, 'messages'), orderBy('creeLe')));
    const jeSuisClient = c.clientId === moi;
    const id = c.etalId + '|' + (jeSuisClient ? 'Vous' : d.id);
    r[id] = {
      id, uuid: d.id, etalId: c.etalId, client: jeSuisClient ? 'Vous' : c.clientPrenom, bon: c.bonCode ?? '', luClient: c.luClient, luPecheur: c.luPecheur,
      messages: msgs.docs.map((m) => {
        const x = m.data() as DocMessage;
        // message vocal : « fb: » + emplacement, téléchargé seulement au moment de l'écoute
        return { id: m.id, auteur: x.auteur, texte: x.texte, position: x.position, audio: x.audio ? { uri: 'fb:' + x.audio.chemin, duree: x.audio.duree } : undefined, heure: minutesMartinique(x.creeLe ?? new Date()) };
      }),
    };
  }));
  return r;
}

type DocDemande = { proId: string; proRaison: string; proType: InfosPro['type']; proCommune: string; espece: string; kg: number; prixMaxKg: number; pour: Demande['pour']; note?: string; livraison?: Demande['livraison']; statut: Demande['statut']; etalId?: string; bonCode?: string; particulier?: boolean; creeLe: Timestamp | null };
export async function chargerDemandes(moi: string): Promise<Demande[]> {
  const c = await droits();
  const qs = [];
  if (c?.role === 'pro' || c?.role === 'client') qs.push(query(collection(db(), 'demandes'), where('proId', '==', moi)));
  if (c?.role === 'pecheur' && c.verifie) qs.push(query(collection(db(), 'demandes'), where('statut', '==', 'ouverte')));
  if (c?.role === 'pecheur' && c.etalId) qs.push(query(collection(db(), 'demandes'), where('etalId', '==', c.etalId)));
  const docs = (await Promise.all(qs.map((q) => essai(() => getDocs(q))))).flatMap((r) => r.docs);
  const vus = new Set<string>();
  return docs.filter((d) => !vus.has(d.id) && !!vus.add(d.id)).map((d) => ({ id: d.id, ...(d.data() as DocDemande) }))
    .filter((x) => x.statut !== 'annulee').sort((a, b) => (b.creeLe?.toMillis() ?? 0) - (a.creeLe?.toMillis() ?? 0))
    .map((x) => ({
      id: x.id, auteur: x.proId === moi ? 'Vous' : x.proRaison, pro: x.particulier ? undefined : { raison: x.proRaison, type: x.proType, siret: '', commune: x.proCommune },
      espece: x.espece, kg: Number(x.kg), prixMaxKg: Number(x.prixMaxKg), pour: x.pour, note: x.note, livraison: x.livraison,
      statut: x.statut, etalId: x.etalId, bon: x.bonCode, creeLe: minutesMartinique(x.creeLe ?? new Date()),
    }));
}
export async function especesSuivies() {
  const u = await utilisateur(); if (!u) return [];
  return ((await getDoc(doc(db(), 'profils', u.uid))).data()?.suivis ?? []) as string[];
}
// Pêcheurs favoris (identifiants d'étals)
export async function etalsFavoris() {
  const u = await utilisateur(); if (!u) return [];
  return ((await getDoc(doc(db(), 'profils', u.uid))).data()?.favoris ?? []) as string[];
}
export async function suivreEtal(etalId: string, oui: boolean) {
  const uid = await moi();
  await essai(() => updateDoc(doc(db(), 'profils', uid), { favoris: oui ? arrayUnion(etalId) : arrayRemove(etalId) }));
}

// Temps réel : la fonction est appelée dès qu'une donnée change (message, bon payé, arrivage…)
export function ecouterChangements(f: () => void): () => void {
  let minuteur: ReturnType<typeof setTimeout> | null = null;
  const plusTard = () => { if (minuteur) clearTimeout(minuteur); minuteur = setTimeout(f, 400); };
  let ecoutes: Unsubscribe[] = [];
  const arreter = () => { ecoutes.forEach((u) => u()); ecoutes = []; };
  const surErreur = () => { /* droits pas encore à jour : la prochaine connexion relancera l'écoute */ };
  const fin = onAuthStateChanged(auth(), async (u) => {
    arreter();
    ecoutes.push(onSnapshot(query(collection(db(), 'etals'), where('statut', '==', 'verifie'), where('stripePret', '==', true)), plusTard, surErreur));
    if (!u) return;
    const c = await droits();
    ecoutes.push(onSnapshot(query(collection(db(), 'conversations'), where('participants', 'array-contains', u.uid)), plusTard, surErreur));
    ecoutes.push(onSnapshot(query(collection(db(), 'bons'), where('clientId', '==', u.uid)), plusTard, surErreur));
    if (c?.role === 'pecheur') {
      ecoutes.push(onSnapshot(query(collection(db(), 'bons'), where('pecheurId', '==', u.uid)), plusTard, surErreur));
      if (c.etalId) ecoutes.push(onSnapshot(doc(db(), 'etals', c.etalId), plusTard, surErreur));
      if (c.verifie) ecoutes.push(onSnapshot(query(collection(db(), 'demandes'), where('statut', '==', 'ouverte')), plusTard, surErreur));
    }
    if (c?.role === 'pro') ecoutes.push(onSnapshot(query(collection(db(), 'demandes'), where('proId', '==', u.uid)), plusTard, surErreur));
  });
  return () => { fin(); arreter(); };
}

// ───────── Actions ─────────
async function ouvrir(url: string) {
  if (Platform.OS === 'web') { window.location.assign(url); return; }
  const WebBrowser = await import('expo-web-browser');
  await WebBrowser.openBrowserAsync(url);
}

export async function reserver(etalId: string, lignes: LignePanier[], creneau: string, livraison: boolean, adresse?: string) {
  const r = await fonction<{ code: string; url: string }>('creerReservation', {
    etalId, creneau, livraison, adresse: adresse ?? '', lignes: lignes.map((l) => ({ produitId: l.produitId, kg: l.kg, preparation: l.preparation, pieceId: l.pieceId, tete: l.tete, nombre: l.nombre })),
  });
  await ouvrir(r.url); // page de paiement sécurisée de Stripe (empreinte bancaire)
  return r.code;
}
// Livraison proposée par le pêcheur (null = ne livre pas)
export const reglerLivraison = (l: { zone: string; heure?: string; frais: number } | null) =>
  fonction('reglerLivraison', { livraison: l ? { zone: l.zone, heure: l.heure ?? null, frais: l.frais } : null });
export async function payerBon(code: string) { const r = await fonction<{ url: string }>('payerBon', { code }); await ouvrir(r.url); }
export const monQr = (code: string) => fonction<{ signature: string | null; codeRetrait: string | null }>('monQr', { code });
// « preuve » : signature lue dans le QR du client, ou son code de retrait à 6 chiffres
export const verifierBon = (code: string, preuve: string) => fonction<{ valide: boolean; client: string; creneau: string }>('verifierBon', { code, signature: preuve });
export const validerPesee = (code: string, poids: number[], preuve: string) => fonction<{ montantPaye?: number; annule?: boolean }>('validerPesee', { code, poids, preuve });

async function moi() { const u = await utilisateur(); if (!u) throw new ErreurServeur('Session expirée, reconnectez-vous.'); return u.uid; }
// Tous les messages passent par le serveur : il masque les numéros AVANT de les enregistrer
export async function envoyerMessage(conv: string, _auteur: 'client' | 'pecheur', texte?: string, position?: Message['position'], expireLe?: Date) {
  if (position) await fonction('envoyerMessage', { conv, position: { libelle: position.libelle, lat: position.lat, lon: position.lon }, expireLe: (expireLe ?? new Date(Date.now() + 30 * 60000)).getTime() });
  else if (texte) await fonction('envoyerMessage', { conv, texte: texte.slice(0, 1000) });
}
// Message vocal : fichier dans messages-audio/<conversation>/, puis message qui le référence
export async function envoyerAudio(conv: string, _auteur: 'client' | 'pecheur', a: { uri: string; type: string; duree: number; donnees?: Blob }) {
  const corps = a.donnees ?? (await (await fetch(a.uri)).blob());
  const ext = a.type.includes('mp4') || a.type.includes('m4a') || a.type.includes('aac') ? 'm4a' : a.type.includes('ogg') ? 'ogg' : 'webm';
  const chemin = conv + '/' + Date.now() + '.' + ext;
  await moi();
  await essai(() => uploadBytes(ref(_st, 'messages-audio/' + chemin), corps, { contentType: a.type }));
  await fonction('envoyerMessage', { conv, audio: { chemin, duree: Math.max(1, Math.min(120, Math.round(a.duree))) } });
}
// Adresse d'écoute d'un message vocal (fichier privé : droits vérifiés par les règles)
// Le fichier est téléchargé avec le jeton de connexion de la personne : aucun lien partageable n'est créé.
export const lienAudio = (chemin: string) => fichierPrive('messages-audio/' + chemin, 'Message vocal indisponible.');
// Facture PDF d'un pro (privée : l'acheteur et le vendeur seulement)
export const lienFacture = (numero: string) => fichierPrive('factures/' + numero + '.pdf', 'Facture pas encore disponible : réessayez dans quelques minutes.');
export const lienNoteVente = (numero: string) => fichierPrive('notes-vente/' + numero + '.pdf', 'Note de vente pas encore disponible : réessayez dans quelques minutes.');
async function fichierPrive(chemin: string, siAbsent: string) {
  init();
  const r = ref(_st, chemin);
  if (Platform.OS === 'web') { try { return URL.createObjectURL(await getBlob(r)); } catch { throw new ErreurServeur(siAbsent); } }
  const u = await utilisateur();
  if (!u) throw new ErreurServeur('Session expirée, reconnectez-vous.');
  const FS = await import('expo-file-system');
  const local = FS.cacheDirectory + chemin.replace(/[^A-Za-z0-9_.-]/g, '_');
  const url = (EMULATEUR ? 'http://' + EMULATEUR + ':9199' : 'https://firebasestorage.googleapis.com') + '/v0/b/' + r.bucket + '/o/' + encodeURIComponent(r.fullPath) + '?alt=media';
  const res = await FS.downloadAsync(url, local, { headers: { Authorization: 'Firebase ' + (await u.getIdToken()) } });
  if (res.status !== 200) throw new ErreurServeur(siAbsent);
  return res.uri;
}
// Signaler (et éventuellement bloquer) une conversation
export const signaler = (conv: string, motif: string, bloquer: boolean) => fonction<{ ok: boolean }>('signaler', { conv, motif, bloquer });
// Appel par Internet : jeton délivré par le serveur aux deux personnes de la conversation seulement
export const jetonAppel = (conv: string) =>
  fonction<{ appId: string; canal: string; jeton: string; numero: number; autre: number; reponse: boolean }>('jetonAppel', { conv });
// Suivi étape par étape d'un bon (écrit par le serveur)
export async function chargerSuivi(code: string): Promise<EtapeSuivi[]> {
  const q = await essai(() => getDocs(query(collection(db(), 'bons', code, 'historique'), orderBy('n'))));
  return q.docs.map((d) => { const x = d.data(); return { etape: x.etape, par: x.par, quand: (x.quand as Timestamp).toMillis(), details: x.details ?? {} }; });
}
export async function marquerLu(conv: string, role: 'client' | 'pecheur') {
  await updateDoc(doc(db(), 'conversations', conv), role === 'client' ? { luClient: true } : { luPecheur: true });
}

// Photo de la pêche : déposée dans arrivages/<étal>/, renvoie son emplacement
export async function envoyerPhoto(etalId: string, uri: string, type = 'image/jpeg') {
  const corps = await (await fetch(uri)).blob();
  const chemin = 'arrivages/' + etalId + '/' + Date.now() + (type === 'image/png' ? '.png' : type === 'image/webp' ? '.webp' : '.jpg');
  init();
  await essai(() => uploadBytes(ref(_st, chemin), corps, { contentType: type }));
  return chemin;
}
// idEnvoi : le même arrivage renvoyé (réseau faible) n'est appliqué qu'une fois
export async function publierArrivage(_etalId: string, lignes: Omit<Produit, 'id'>[], photoChemin?: string, idEnvoi?: string) {
  await fonction('publierArrivage', { lignes, ...(photoChemin ? { photoChemin } : {}), ...(idEnvoi ? { idEnvoi } : {}) });
}

// Besoin d'un pro : créé par le serveur (coordonnées tirées de sa fiche, note masquée)
export async function posterDemande(d: { espece: string; kg: number; prixMaxKg: number; pour: Demande['pour']; note?: string; livraison?: Demande['livraison'] }) {
  await fonction('posterDemande', { espece: d.espece, kg: d.kg, prixMaxKg: d.prixMaxKg, pour: d.pour, note: d.note ?? '', livraison: !!d.livraison });
}
export async function annulerDemande(id: string) { await essai(() => updateDoc(doc(db(), 'demandes', id), { statut: 'annulee' })); }
export const accepterDemande = (id: string) => fonction<{ code: string }>('accepterDemande', { id });

export const comptePaiement = (action: 'lien' | 'etat') => fonction<{ url?: string; pret?: boolean }>('comptePaiement', { action });
export async function ouvrirComptePaiement() { const r = await comptePaiement('lien'); if (r.url) await ouvrir(r.url); }

export const exporterDonnees = () => fonction<Record<string, unknown>>('compte', { action: 'exporter' });
export async function supprimerCompte() { await fonction('compte', { action: 'supprimer' }); await signOut(auth()).catch(() => {}); }

// Alertes de « mes poissons préférés » : de tous les pêcheurs ou seulement des favoris
export async function alertesDe(): Promise<'tous' | 'favoris'> {
  const u = await utilisateur(); if (!u) return 'tous';
  return (await getDoc(doc(db(), 'profils', u.uid))).data()?.alertesDe === 'favoris' ? 'favoris' : 'tous';
}
export async function choisirAlertes(v: 'tous' | 'favoris') {
  const uid = await moi();
  await essai(() => updateDoc(doc(db(), 'profils', uid), { alertesDe: v }));
}
// Espèces suivies (« prévenez-moi quand il y a du thazard »)
export async function suivre(espece: string, oui: boolean) {
  const uid = await moi();
  await essai(() => updateDoc(doc(db(), 'profils', uid), { suivis: oui ? arrayUnion(espece) : arrayRemove(espece) }));
}

// Notifications sur le téléphone (appli installée seulement)
export async function enregistrerNotifications() {
  if (Platform.OS === 'web') {
    // déjà autorisées sur ce navigateur : on renouvelle le jeton sans rien demander
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') await activerNotificationsWeb().catch(() => {});
    return;
  }
  try {
    const Device = await import('expo-device');
    const N = await import('expo-notifications');
    if (!Device.isDevice) return;
    let { status } = await N.getPermissionsAsync();
    if (status !== 'granted') status = (await N.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
    const jeton = (await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    await fonction('enregistrerJeton', { jeton });
  } catch { /* notifications facultatives */ }
}

// Notifications sur le site et l'appli d'écran d'accueil (Firebase Cloud Messaging).
// À appeler depuis un geste de l'utilisateur (bouton) : l'iPhone l'exige pour demander l'autorisation.
// Clé publique « Web Push » : console Firebase > Paramètres du projet > Cloud Messaging > Certificats Web Push.
export const CLE_VAPID = process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY ?? '';
export async function activerNotificationsWeb(): Promise<'actives' | 'refusees' | 'impossibles'> {
  if (Platform.OS !== 'web' || !CLE_VAPID) return 'impossibles';
  const M = await import('firebase/messaging');
  if (!(await M.isSupported().catch(() => false))) return 'impossibles';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return 'refusees';
  init();
  const enregistrement = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  const jeton = await M.getToken(M.getMessaging(getApp()), { vapidKey: CLE_VAPID, serviceWorkerRegistration: enregistrement });
  if (!jeton) return 'impossibles';
  await fonction('enregistrerJeton', { jeton, web: true });
  return 'actives';
}

// ───────── Espace équipe (administration) ─────────
export type Dossier = { etalId: string; prenom: string; port: string; bateau: string; stripePret: boolean; creeLe: string | null; immatriculation: string; nomLegal: string | null; numeroMarin: string; motifRefus: string | null };
export type SignalementEquipe = { id: string; conv: string; bonCode: string | null; motif: string; bloquer: boolean; le: string | null; par: { prenom: string; role: string }; contre: { prenom: string; role: string } };
export type FactureEquipe = { numero: string; bon: string; emiseLe: string; acheteur: string; vendeur: string; totalTtc: number };
export const equipeAcces = async () => (await fonction<{ equipe: boolean }>('equipeAcces', {})).equipe;
export type AvisEquipe = { code: string; etalId: string; prenom: string; note: number; commentaire: string; le: string | null };
export type Ecart = { code: string; paiement: string; stripe: string; base: string; probleme: string; corrige?: boolean };
export type ControleEquipe = { jour: string; ok: boolean; anomalies: number; verifies: number; ecarts: Ecart[]; erreurs: string[] };
export type AvoirEquipe = { id: string; facture: string; bon: string; montant: number; motif: string };
export type NoteVenteEquipe = { numero: string; bon: string; venduLe: string; aTransmettreAvant: string; acheteur: string; vendeur: string; totalKg: number };
export const equipeTableau = () => fonction<{ dossiers: Dossier[]; signalements: SignalementEquipe[]; factures: FactureEquipe[]; avis: AvisEquipe[]; controle: ControleEquipe | null; avoirs: AvoirEquipe[]; notesVente: NoteVenteEquipe[] }>('equipeTableau', {});
export const equipeControler = () => fonction<{ jour: string; ok: boolean; anomalies: number; rapprochement: { verifies: number; ecarts: Ecart[] }; integrite: { erreurs: string[] } }>('equipeControler', {});
export const equipeRembourser = (code: string, motif: string, montant?: number) => fonction<{ montant: number; total: boolean }>('equipeRembourser', { code, motif, ...(montant ? { montant } : {}) });
export const equipeDac7 = (annee: number) => fonction<{ nom: string; csv: string; vendeurs: number }>('equipeDac7', { annee });
export const equipeRetirerAvis = (code: string) => fonction<{ ok: boolean }>('equipeRetirerAvis', { code });
export const equipeDossier = (etalId: string, decision: 'verifier' | 'refuser' | 'suspendre', motif = '') => fonction<{ statut: string }>('equipeDossier', { etalId, decision, motif });
export const equipeSignalement = (id: string, decision: 'classer' | 'suspendre') => fonction<{ ok: boolean }>('equipeSignalement', { id, decision });
export const equipeFacture = (numero: string) => fonction<{ nom: string; pdf: string }>('equipeFacture', { numero }); // facture (FA-…) ou note de vente (NV-…)
export const equipeNoteTransmise = (numero: string) => fonction<{ ok: boolean }>('equipeNoteTransmise', { numero });

// ───────── Avis ─────────
export const laisserAvis = (code: string, note: number, commentaire: string) => fonction<{ ok: boolean }>('laisserAvis', { code, note, commentaire });
export async function chargerAvis(etalId: string): Promise<Avis[]> {
  const q = await getDocs(query(collection(db(), 'avis'), where('etalId', '==', etalId), orderBy('le', 'desc'), limit(5)));
  return q.docs.map((d) => { const a = d.data(); return { code: d.id, prenom: a.prenom, note: a.note, commentaire: a.commentaire ?? '', le: a.le?.toDate?.().toISOString() ?? '', achatLe: a.achatLe?.toDate?.().toISOString() ?? undefined }; });
}

// ───────── Réservations avant la sortie ─────────
const iso = (x: unknown) => (x as Timestamp)?.toDate?.().toISOString() ?? '';
export async function chargerSorties(): Promise<Sortie[]> {
  const q = await getDocs(query(collection(db(), 'sorties'), where('statut', '==', 'annoncee')));
  return q.docs.map((d) => { const s = d.data(); return { etalId: d.id, prenom: s.prenom, port: s.port, bateau: s.bateau ?? '', retour: iso(s.retour), especes: s.especes ?? [], reserveKg: s.reserveKg ?? {}, statut: s.statut }; })
    .filter((s) => Date.parse(s.retour) > Date.now() - 6 * 3600_000);
}
export async function chargerPrecommandes(uid: string): Promise<Precommande[]> {
  const [a, b] = await Promise.all([
    getDocs(query(collection(db(), 'precommandes'), where('clientId', '==', uid))),
    getDocs(query(collection(db(), 'precommandes'), where('etalId', '==', uid))),
  ]);
  const vu = new Map<string, Precommande>();
  for (const d of [...a.docs, ...b.docs]) {
    const p = d.data();
    vu.set(d.id, { id: d.id, etalId: p.etalId, clientPrenom: p.clientPrenom, espece: p.espece, kg: p.kg, prixKg: p.prixKg, statut: p.statut, bonCode: p.bonCode ?? undefined, kgServi: p.kgServi, raison: p.raison, mienne: p.clientId === uid });
  }
  return [...vu.values()];
}
export const annoncerSortie = (retour: string, especes: { espece: string; prixKg: number; kgMax: number }[]) => fonction<{ ok: boolean }>('annoncerSortie', { retour, especes });
export const precommander = (etalId: string, espece: string, kg: number) => fonction<{ id: string }>('precommander', { etalId, espece, kg });
export const annulerPrecommande = (id: string) => fonction<{ ok: boolean }>('annulerPrecommande', { id });
export const annulerSortie = (motif: string) => fonction<{ ok: boolean }>('annulerSortie', { motif });

// ───────── Annulations ─────────
export const annulerParClient = (code: string) => fonction<{ ok: boolean }>('annulerParClient', { code });
export const annulerParPecheur = (code: string) => fonction<{ ok: boolean }>('annulerParPecheur', { code });
export const clientAbsent = (code: string) => fonction<{ debite: number }>('clientAbsent', { code });

// ───────── Mes ventes (pêcheur) ─────────
export type Periode = { nombre: number; montant: number; commissions: number };
export type MesVentes = { semaine: Periode; mois: Periode; annee: Periode; parMois: { mois: string; montant: number }[];
  dernieres: { code: string; client: string; montant: number; commission: number; rembourse: number; le: string | null }[];
  soldeDisponible: number; soldeEnAttente: number; virements: { montant: number; date: string; statut: string }[] };
export const mesVentes = () => fonction<MesVentes>('mesVentes', {});

// ───────── Chiffres (espace équipe) ─────────
export type PeriodeChiffres = { ventes: number; montant: number; revenuPlateforme: number; panierMoyen: number; pecheursActifs: number; clientsActifs: number; clientsFideles: number; pros: number };
export type Chiffres = { jour: PeriodeChiffres; semaine: PeriodeChiffres; mois: PeriodeChiffres; parJour: { jour: string; ventes: number; montant: number }[];
  annulations30j: number; absences30j: number; pecheursVerifies: number };
export const equipeChiffres = () => fonction<Chiffres>('equipeChiffres', {});
