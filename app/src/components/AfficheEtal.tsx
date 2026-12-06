// Visuel d'un étal quand le pêcheur n'a pas encore mis de photo :
// fond bleu marine (trois nuances selon le port), vague claire, nom du port dans la police du logo.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { heure } from '../format';
import { couleurs as c, polices as f } from '../theme';
import type { Etal } from '../types';
import { T } from './ui';

const NUANCES: [string, string][] = [['#12355b', '#1f4f80'], ['#0f2c4c', '#1a4573'], ['#163e66', '#245a8c']];
const nuance = (port: string) => NUANCES[[...port].reduce((n, ch) => n + ch.charCodeAt(0), 0) % NUANCES.length];

export function AfficheEtal({ etal: e, hauteur }: { etal: Etal; hauteur: number }) {
  const [haut, bas] = nuance(e.port);
  // identifiant unique par affiche (deux écrans ouverts à la fois ne doivent pas partager le même dégradé)
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  // nom court : « Dorade coryphène » → « Dorade », mais « Poisson volant » reste entier
  const court = (x: string) => (x.length <= 14 ? x : x.split(' ')[0]);
  const especes = [...new Set(e.produits.map((p) => court(p.espece)))].slice(0, 3);
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} accessibilityLabel={'Étal au port de ' + e.port}>
      <Svg width="100%" height="100%" viewBox="0 0 300 150" preserveAspectRatio="none" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={haut} />
            <Stop offset="1" stopColor={bas} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="300" height="150" fill={`url(#${id})`} />
        <Path d="M0 112 C 50 96, 90 124, 150 110 S 250 94, 300 108 L300 150 L0 150 Z" fill="#ffffff" opacity={0.07} />
        <Path d="M0 128 C 60 116, 110 140, 170 128 S 260 116, 300 126 L300 150 L0 150 Z" fill="#ffffff" opacity={0.07} />
      </Svg>
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 12, gap: 5 }}>
        <T gras style={{ color: 'rgba(255,255,255,0.78)', fontSize: 12 }}>Débarqué à {heure(e.debarque)}</T>
        <T style={{ fontFamily: f.logo, fontSize: hauteur > 140 ? 34 : 30, lineHeight: hauteur > 140 ? 34 : 30, color: '#fff', letterSpacing: 1 }} numberOfLines={1}>{e.port.toUpperCase()}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center', height: 20, overflow: 'hidden' }}>
          {especes.map((x) => (
            <View key={x} style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
              <T gras style={{ color: '#fff', fontSize: 12 }}>{x}</T>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
