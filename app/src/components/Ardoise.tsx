import { Image, Platform, StyleSheet, View } from 'react-native';
import { coupesPossibles, disponible } from '../formats';
import { heure } from '../format';
import type { Etal, Produit } from '../types';
import { T } from './ui';

// « L'ardoise du marché » (À L'ESSAI, demande du porteur du 07/12/2026) : en tête de l'étal,
// la pêche du jour écrite à la craie, comme sur l'ardoise d'un étal au port.
// Pour la retirer : passer ARDOISE à false (l'étal reprend son affiche).
export const ARDOISE = true;

const CRAIE = '#f4f1e8', FOND = '#23302f', BOIS = '#8a6a46';
const craie = { fontFamily: 'Caveat_700Bold', color: CRAIE } as const;

// prix « à la craie » : 16 € au lieu de 16,00 €
const prix = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €';

function ligne(p: Produit) {
  const coupes = coupesPossibles(p);
  const seule = p.format === 'kilo' && coupes.length === 1 && /^En /.test(coupes[0].nom) ? coupes[0] : undefined;
  const nom = p.espece + (p.format === 'portion' && p.portion ? ' · ' + p.portion.type.toLowerCase()
    : p.format === 'piece' && p.espece !== 'Langouste' ? ' entier' : seule ? ' ' + seule.nom.toLowerCase() : '');
  if (p.format === 'lot' && p.lot) return { nom, detail: 'le lot de ' + p.lot.quantite + (p.lot.unite === 'kg' ? ' kg' : ''), prix: prix(p.lot.prix) };
  return { nom, detail: p.format === 'portion' ? 'en barquettes' : undefined, prix: prix(p.prixKg + (seule?.supplementKg ?? 0)) + '/kg' };
}

export function Ardoise({ etal, enTete = false, hautSur = 0 }: { etal: Etal; enTete?: boolean; hautSur?: number }) {
  const jour = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <View style={[st.ardoise, enTete ? { paddingTop: 58 + hautSur } : st.carte]} accessibilityLabel={'Ardoise : pêche du jour de ' + etal.pecheur}>
      <T style={[craie, { fontSize: 36, lineHeight: 38, textAlign: 'center' }]}>Pêche du jour</T>
      <T style={[craie, { fontFamily: 'Caveat_600SemiBold', fontSize: 21, opacity: 0.85, textAlign: 'center' }]}>{jour} · {etal.port}</T>
      <View style={st.trait} />
      {etal.produits.map((p) => {
        const l = ligne(p), fini = !disponible(p);
        return (
          <View key={p.id} style={st.ligne}>
            <View style={{ flexShrink: 1 }}>
              <T numberOfLines={1} style={[craie, { fontSize: 27, lineHeight: 31 }, fini && st.barre]}>{l.nom}</T>
              {l.detail ? <T style={[craie, { fontFamily: 'Caveat_600SemiBold', fontSize: 19, lineHeight: 19, opacity: 0.75 }]}>{l.detail}</T> : null}
            </View>
            <View style={st.points} />
            <T style={[craie, { fontSize: 27, lineHeight: 31 }]}>{fini ? 'épuisé' : l.prix}</T>
          </View>
        );
      })}
      <View style={st.trait} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: -18 }}>
        <T style={[craie, { flex: 1, fontFamily: 'Caveat_600SemiBold', fontSize: 21, marginBottom: 22 }]}>Retrait au port jusqu’à {heure(etal.limiteRetrait)}</T>
        <Image source={require('../../assets/personnage/hd/tend.png')} style={st.pecheur} resizeMode="contain" accessibilityLabel="Le pêcheur tend son poisson" />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ardoise: { backgroundColor: FOND, paddingHorizontal: 20, paddingBottom: 18, borderBottomWidth: 9, borderBottomColor: BOIS, overflow: 'hidden' },
  carte: { marginHorizontal: 16, marginBottom: 14, paddingTop: 18, borderRadius: 14, borderWidth: 9, borderColor: BOIS },
  trait: { height: 2, backgroundColor: 'rgba(244,241,232,0.5)', borderRadius: 2, marginVertical: 10, marginHorizontal: 16, transform: [{ rotate: '-0.6deg' }] },
  ligne: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingVertical: 3 },
  points: { flex: 1, minWidth: 16, height: 18, borderBottomWidth: 2, borderStyle: Platform.OS === 'web' ? 'dotted' : 'dashed', borderBottomColor: 'rgba(244,241,232,0.45)' },
  barre: { textDecorationLine: 'line-through', opacity: 0.5 },
  pecheur: { width: 108, height: 100, marginRight: -10 },
});
