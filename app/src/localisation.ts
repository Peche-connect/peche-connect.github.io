// Trouver l'île (et le port le plus proche) grâce à la localisation du téléphone.
// La position ne quitte jamais le téléphone : elle sert seulement à choisir le port le plus proche.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { portLePlusProche } from './data/demo';

const DEJA = 'peche-connect-lieu-choisi';

export async function portParPosition(): Promise<string | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
    return portLePlusProche(p.coords.latitude, p.coords.longitude);
  } catch { return null; }
}

// Première visite : on propose une seule fois l'île de la personne ; ensuite, son choix est gardé
export async function premiereVisite(): Promise<boolean> {
  const v = await AsyncStorage.getItem(DEJA).catch(() => '1');
  if (v) return false;
  await AsyncStorage.setItem(DEJA, '1').catch(() => {});
  return true;
}
export const lieuChoisi = () => AsyncStorage.setItem(DEJA, '1').catch(() => {});
