// Initiation à la pêche professionnelle : carte réutilisée sur l'accueil et dans la liste.
// Pas de pictogrammes : une affiche marine avec le port en Bebas Neue (comme les étals).
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { euro } from '../format';
import type { Initiation } from '../types';
import { couleurs as c, polices as f } from '../theme';
import { T } from './ui';

export function CarteInitiation({ ini, largeur }: { ini: Initiation; largeur?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Initiation avec ' + ini.pecheur + ' : ' + ini.titre}
      onPress={() => router.push({ pathname: '/initiation/[id]', params: { id: ini.id } })}
      style={{ width: largeur ?? 280, borderWidth: 1, borderColor: c.ligne, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff' }}>
      <View style={{ backgroundColor: c.marine, padding: 14, height: 96, justifyContent: 'flex-end', gap: 2 }}>
        <T gras style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Initiation · {ini.duree}</T>
        <T style={{ fontFamily: f.logo, color: '#fff', fontSize: 30, lineHeight: 32 }}>{ini.port.toUpperCase()}</T>
      </View>
      <View style={{ padding: 14, gap: 4 }}>
        <T tresGras style={{ fontSize: 16 }} numberOfLines={2}>{ini.titre}</T>
        <T gris petit>Avec {ini.pecheur} · {ini.quand}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <View style={{ backgroundColor: c.accent, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}><T tresGras petit>{euro(ini.prixPersonne)} / pers.</T></View>
          <T gris petit>{ini.places} place{ini.places > 1 ? 's' : ''} · dès {ini.ageMin} ans</T>
        </View>
      </View>
    </Pressable>
  );
}
