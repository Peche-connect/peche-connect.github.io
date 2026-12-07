import { router } from 'expo-router';
import { Image, Pressable, View } from 'react-native';
import { euro } from '../format';
import { disponible, peuDispo } from '../formats';
import { useApp } from '../store';
import { couleurs as c } from '../theme';
import type { Etal } from '../types';
import { AfficheEtal } from './AfficheEtal';
import { IcLivraison } from './icones';
import { Pastille, Prix, T, s } from './ui';

export function CarteEtal({ etal: e, large, largeur }: { etal: Etal; large?: boolean; largeur?: number }) {
  const app = useApp();
  const frais = app.frais(e);
  const dispo = e.produits.filter(disponible);
  const bientot = dispo.length > 0 && dispo.every(peuDispo);
  const mp = app.minPrix(e);
  const hauteur = largeur ? Math.round(Math.min(170, largeur * 0.58)) : large ? 150 : 130;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/etal/[id]', params: { id: e.id } })}
      // survol à la souris (ordinateur) : la carte se soulève légèrement
      style={(etat) => [{ width: largeur ?? (large ? '100%' : 260), gap: 5 }, (etat as { hovered?: boolean }).hovered && { transform: [{ translateY: -2 }] }]}>
      <View style={[s.photo, { height: hauteur, overflow: 'hidden' }]}>
        {e.photo ? <Image source={{ uri: e.photo }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" accessibilityLabel={'Pêche du jour de ' + e.pecheur} /> : <AfficheEtal etal={e} hauteur={hauteur} />}
        <View style={{ position: 'absolute', left: 10, top: 10 }}>
          {bientot
            ? <View style={{ backgroundColor: c.alerte, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}><T gras style={{ color: '#fff', fontSize: 12 }}>Bientôt épuisé</T></View>
            : e.photo && frais ? <Pastille texte="Moins d’1 h" /> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T tresGras style={{ fontSize: 16 }}>Étal de {e.pecheur}</T>
        <View style={{ backgroundColor: c.doux, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}><T gras petit>{e.avis ? String(e.note).replace('.', ',') + ' ★' : 'Nouveau'}</T></View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <T gris numberOfLines={1} style={{ flexShrink: 1 }}>{[...new Set(dispo.map((p) => p.espece))].join(', ') || 'Pas encore d’arrivage'}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {mp !== null ? <Prix texte={'dès ' + euro(mp) + '/kg'} /> : null}
        <T gris petit>{app.km(e)} km</T>
        {e.livraison ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityLabel="Livraison possible"><IcLivraison taille={16} couleur={c.texte} epais={1.8} /><T gras petit>Livraison</T></View> : null}
      </View>
    </Pressable>
  );
}
