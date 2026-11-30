// Site et appli d'écran d'accueil (PWA) : détection iPhone / plein écran, état des notifications.
import { Platform } from 'react-native';

const nav = (): (Navigator & { standalone?: boolean }) | null => (Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator : null);

/** iPhone ou iPad (Safari, Chrome… : tous passent par le moteur d'Apple) */
export function estIos(): boolean {
  const n = nav();
  if (!n) return false;
  return /iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
}

/** Ouvert depuis l'icône de l'écran d'accueil (plein écran, sans la barre du navigateur) */
export function estEcranAccueil(): boolean {
  const n = nav();
  if (!n) return false;
  return n.standalone === true || (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches === true);
}

/** Téléphone (pour ne pas proposer l'écran d'accueil sur ordinateur) */
export function estMobile(): boolean {
  const n = nav();
  return !!n && (estIos() || /Android/i.test(n.userAgent));
}

export type EtatNotifs = 'actives' | 'refusees' | 'possibles' | 'ecran-accueil-requis' | 'impossibles';

/** Ce qu'on peut proposer pour les notifications sur le site */
export function etatNotificationsWeb(): EtatNotifs {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'impossibles';
  // iPhone : notifications seulement dans l'appli ajoutée à l'écran d'accueil (iOS 16.4 et plus)
  if (estIos() && !estEcranAccueil()) return 'ecran-accueil-requis';
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return 'impossibles';
  if (Notification.permission === 'granted') return 'actives';
  if (Notification.permission === 'denied') return 'refusees';
  return 'possibles';
}
