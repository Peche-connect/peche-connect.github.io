// Grand écran (site ouvert sur un ordinateur) : menu en haut, contenu centré, étals en grille.
import { Platform, useWindowDimensions } from 'react-native';

export const LARGEUR_MAX = 1120; // largeur du contenu sur ordinateur
export const MARGE = 16;

export function useGrandEcran() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 900;
}

// Nombre de colonnes et largeur d'une carte d'étal pour la grille
export function useGrille(ecart = 16) {
  const { width } = useWindowDimensions();
  const grand = Platform.OS === 'web' && width >= 900;
  const utile = Math.min(width, LARGEUR_MAX) - MARGE * 2;
  const colonnes = !grand ? 1 : utile >= 1000 ? 4 : 3;
  return { grand, colonnes, largeurCarte: Math.floor((utile - ecart * (colonnes - 1)) / colonnes), ecart };
}
