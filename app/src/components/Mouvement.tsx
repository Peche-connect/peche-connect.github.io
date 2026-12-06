// Petits mouvements de l'accueil, dans l'esprit de la page /lancement :
//  - Apparition : un bloc monte doucement en apparaissant (décalage possible pour les cartes l'une après l'autre) ;
//  - MotsQuiMontent : un titre qui se pose mot à mot.
// Rien ne bouge si le téléphone demande « réduire les animations ». Le pêcheur, lui, reste toujours immobile
// (choix du porteur, 06/12/2026).
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, TextStyle, View, ViewStyle } from 'react-native';
import { T } from './ui';

const natif = Platform.OS !== 'web';
const DOUX = Easing.bezier(0.22, 1, 0.36, 1);

export function useCalme() {
  const [calme, setCalme] = useState(false);
  useEffect(() => {
    let vivant = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (vivant) setCalme(v); }).catch(() => {});
    const abo = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setCalme);
    return () => { vivant = false; abo?.remove?.(); };
  }, []);
  return calme;
}

export function Apparition({ delai = 0, decalage = 18, style, children }: { delai?: number; decalage?: number; style?: ViewStyle; children: React.ReactNode }) {
  const calme = useCalme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (calme) { v.setValue(1); return; }
    Animated.timing(v, { toValue: 1, duration: 650, delay: delai, easing: DOUX, useNativeDriver: natif }).start();
  }, [calme]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [decalage, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function MotsQuiMontent({ texte, style, delai = 0, pas = 70 }: { texte: string; style?: TextStyle; delai?: number; pas?: number }) {
  const calme = useCalme();
  const mots = texte.split(' ');
  const vals = useRef(mots.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (calme) { vals.forEach((x) => x.setValue(1)); return; }
    Animated.sequence([Animated.delay(delai), Animated.stagger(pas, vals.map((x) => Animated.timing(x, { toValue: 1, duration: 600, easing: DOUX, useNativeDriver: natif })))]).start();
  }, [calme]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }} accessible accessibilityRole="header" accessibilityLabel={texte}>
      {mots.map((m, i) => (
        <Animated.View key={i} style={{ opacity: vals[i], transform: [{ translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
          <T tresGras style={style}>{m + (i < mots.length - 1 ? ' ' : '')}</T>
        </Animated.View>
      ))}
    </View>
  );
}

// Bulle qui « éclot » (le pêcheur parle) après un court délai
export function Bulle({ texte, delai = 900, style }: { texte: string; delai?: number; style?: ViewStyle }) {
  const calme = useCalme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (calme) { v.setValue(1); return; }
    Animated.spring(v, { toValue: 1, delay: delai, friction: 5, tension: 90, useNativeDriver: natif }).start();
  }, [calme]);
  return (
    <Animated.View style={[{ position: 'absolute', backgroundColor: '#fff', borderRadius: 16, borderBottomLeftRadius: 4, paddingHorizontal: 12, paddingVertical: 7, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }, style]}>
      <T tresGras style={{ color: '#12355b', fontSize: 13 }}>{texte}</T>
    </Animated.View>
  );
}
