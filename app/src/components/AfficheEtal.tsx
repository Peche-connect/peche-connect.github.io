// Visuel d'un étal quand le pêcheur n'a pas encore mis de photo :
// fond bleu marine (trois nuances selon le port), vague claire, seulement le nom du port.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { couleurs as c, polices as f } from '../theme';
import type { Etal } from '../types';
import { T } from './ui';

const NUANCES: [string, string][] = [['#12355b', '#1f4f80'], ['#0f2c4c', '#1a4573'], ['#163e66', '#245a8c']];
const nuance = (port: string) => NUANCES[[...port].reduce((n, ch) => n + ch.charCodeAt(0), 0) % NUANCES.length];

export function AfficheEtal({ etal: e, hauteur }: { etal: Etal; hauteur: number }) {
  const [haut, bas] = nuance(e.port);
  // identifiant unique par affiche (deux écrans ouverts à la fois ne doivent pas partager le même dégradé)
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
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
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: 12 }}>
        <T style={{ fontFamily: f.logo, fontSize: hauteur > 140 ? 38 : 34, lineHeight: hauteur > 140 ? 38 : 34, color: '#fff', letterSpacing: 1 }} numberOfLines={1}>{e.port.toUpperCase()}</T>
      </View>
    </View>
  );
}
