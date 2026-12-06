// Les étapes du retrait, sur le bon : on voit tout de suite où on en est.
// Les étapes apparaissent l'une après l'autre, les traits entre les étapes faites se remplissent
// et le rond de l'étape en cours « respire » doucement. Rien ne bouge si « réduire les animations ».
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { Apparition, useCalme } from './Mouvement';
import { T } from './ui';
import { couleurs as c } from '../theme';

const natif = Platform.OS !== 'web';
export type Etape = { titre: string; detail?: string };

export function EtapesRetrait({ etapes, enCours }: { etapes: Etape[]; enCours: number }) {
  // enCours = index de l'étape en cours ; etapes.length = tout est fait
  const calme = useCalme();
  const rempli = useRef(new Animated.Value(0)).current;
  const souffle = useRef(new Animated.Value(0)).current;
    useEffect(() => {
    if (calme) { rempli.setValue(1); return; }
    Animated.timing(rempli, { toValue: 1, duration: 700, delay: 500, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: false }).start();
  }, [calme, enCours]);
  useEffect(() => {
    if (calme || enCours >= etapes.length) { souffle.setValue(0); return; }
    const boucle = Animated.loop(Animated.sequence([
      Animated.timing(souffle, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: natif }),
      Animated.timing(souffle, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: natif }),
    ]));
    boucle.start();
    return () => boucle.stop();
  }, [calme, enCours]);

  return (
    <View style={{ marginHorizontal: 16, marginTop: 16 }} accessibilityLabel={'Étape ' + Math.min(enCours + 1, etapes.length) + ' sur ' + etapes.length}>
      <T tresGras style={{ fontSize: 17, marginBottom: 12 }}>{enCours >= etapes.length ? 'Retrait terminé' : 'Comment se passe le retrait'}</T>
      <View>
        {etapes.map((x, i) => {
          const fait = i < enCours;
          const actif = i === enCours;
          return (
            <Apparition key={i} delai={150 + i * 140} decalage={10}>
              <View style={{ flexDirection: 'row', gap: 12, paddingBottom: i < etapes.length - 1 ? 16 : 0 }}>
                <View style={{ width: 29, alignItems: 'center' }}>
                  {i < etapes.length - 1 ? <View style={{ position: 'absolute', top: 29, bottom: -16, width: 3, borderRadius: 2, backgroundColor: c.ligne, overflow: 'hidden' }}>
                    {fait ? <Animated.View style={{ width: 3, backgroundColor: c.marine, height: rempli.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} /> : null}
                  </View> : null}
                  {actif ? <Animated.View style={{ position: 'absolute', width: 29, height: 29, borderRadius: 15, backgroundColor: c.marine,
                    opacity: souffle.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0] }),
                    transform: [{ scale: souffle.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }] }} /> : null}
                  <View style={{ width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: fait || actif ? c.marine : '#fff', borderWidth: 2, borderColor: fait || actif ? c.marine : c.ligne }}>
                    <T tresGras style={{ color: fait || actif ? '#fff' : c.gris, fontSize: 13 }}>{fait ? '✓' : String(i + 1)}</T>
                  </View>
                </View>
                <View style={{ flex: 1, gap: 2, paddingTop: 4 }}>
                  <T tresGras style={{ color: fait || actif ? c.texte : c.gris }}>{x.titre}</T>
                  {x.detail ? <T gris petit>{x.detail}</T> : null}
                </View>
              </View>
            </Apparition>
          );
        })}
      </View>
    </View>
  );
}
