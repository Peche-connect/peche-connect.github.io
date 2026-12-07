import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Apparition } from '../../src/components/Mouvement';
import { Pastille, T, Vide } from '../../src/components/ui';
import { euro, kg } from '../../src/format';
import { libelleLigne, preparationLigne } from '../../src/formats';
import { useApp } from '../../src/store';
import { couleurs as c } from '../../src/theme';

// Réservations du jour, pensées pour le port : d'abord ce qu'il faut préparer (espèce + coupe + kilos),
// puis un bon par client avec un gros bouton « Peser ».
export default function Reservations() {
  const app = useApp();
  const bons = app.bonsPecheur(app.e.session?.etalId);
  const aPreparer = bons.filter((b) => b.statut === 'reserve');
  const retires = bons.filter((b) => b.statut === 'retire');
  const encaisse = retires.reduce((t, b) => t + (b.montantPaye ?? 0), 0);
  // préparation : total par espèce et par coupe (ex. « Thon jaune · en darnes · 3 kg »)
  const prep = new Map<string, { espece: string; coupe: string; kg: number; nombre: number }>();
  aPreparer.forEach((b) => b.lignes.forEach((l) => {
    const coupe = preparationLigne(l) || (l.format === 'portion' || l.format === 'lot' ? libelleLigne(l).replace(l.espece, '').trim() : '');
    const cle = l.espece + '|' + coupe;
    const x = prep.get(cle) ?? { espece: l.espece, coupe, kg: 0, nombre: 0 };
    x.kg += l.kg; x.nombre += l.nombre ?? (l.format === 'piece' ? 1 : 0);
    prep.set(cle, x);
  }));
  const client = (b: typeof bons[number]) => (b.pro ? b.pro.raison : b.client === 'Vous' ? 'Client démo' : b.client);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.fond }}>
      <View style={{ padding: 16, paddingBottom: 8, gap: 4 }}>
        <T tresGras style={{ fontSize: 24 }}>Réservations du jour</T>
        <T gris>Touchez « Peser » quand le client est devant vous.</T>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {!bons.length ? <Vide titre="Pas encore de réservation" texte="Publiez votre arrivage : les réservations apparaîtront ici." /> : (
          <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 6 }}>
            <View style={[st.tuile, { backgroundColor: c.marine }]}>
              <T tresGras style={{ color: '#fff', fontSize: 28 }}>{aPreparer.length}</T>
              <T gras style={{ color: 'rgba(255,255,255,0.85)' }}>{aPreparer.length > 1 ? 'clients à servir' : 'client à servir'}</T>
            </View>
            <View style={[st.tuile, { backgroundColor: c.doux }]}>
              <T tresGras style={{ fontSize: 28 }}>{euro(encaisse)}</T>
              <T gras gris>encaissés aujourd’hui</T>
            </View>
          </View>
        )}
        {prep.size ? (
          <Apparition delai={100} style={{ marginHorizontal: 16, marginTop: 10 }}>
            <View style={st.carte}>
              <T tresGras style={{ fontSize: 17 }}>À préparer</T>
              {[...prep.values()].map((x) => (
                <View key={x.espece + x.coupe} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <T style={{ flex: 1 }}><T tresGras>{x.espece}</T>{x.coupe ? ' · ' + x.coupe : ''}</T>
                  <T tresGras>{x.kg ? '≈ ' + kg(Math.round(x.kg * 10) / 10) : x.nombre + ' × '}</T>
                </View>
              ))}
            </View>
          </Apparition>
        ) : null}
        {aPreparer.length ? <T tresGras style={st.h2}>À servir</T> : null}
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          {aPreparer.map((b, i) => (
            <Apparition key={b.code} delai={180 + i * 80}>
              <View style={st.carte}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <T tresGras style={{ fontSize: 18, flex: 1 }}>{client(b)}</T>
                  <Pastille texte={b.creneau} />
                </View>
                <T gris petit>Bon {b.code}</T>
                {b.pro || b.livraison ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{b.pro ? <Pastille texte={'Pro · ' + b.pro.type} fonce /> : null}{b.livraison ? <Pastille texte={b.livraison.par === 'pecheur' ? 'À livrer' : 'Livraison par chauffeur'} style={{ backgroundColor: c.doux }} /> : null}</View> : null}
                {b.livraison?.par === 'pecheur' ? <T gras>{b.livraison.adresse}</T> : null}
                {b.lignes.map((l, k) => (
                  <T key={k}>{libelleLigne(l)}{preparationLigne(l) ? <T tresGras>{' · ' + preparationLigne(l)}</T> : null}</T>
                ))}
                <Pressable accessibilityRole="button" accessibilityLabel={'Peser le bon ' + b.code} onPress={() => router.push({ pathname: '/pesee/[code]', params: { code: b.code } })} style={st.bouton}>
                  <T tresGras style={{ color: '#fff', fontSize: 16 }}>Peser</T>
                </Pressable>
              </View>
            </Apparition>
          ))}
        </View>
        {retires.length ? <T tresGras style={[st.h2, { marginTop: 18 }]}>Déjà servis</T> : null}
        {retires.map((b) => (
          <Pressable key={b.code} onPress={() => router.push({ pathname: '/pesee/[code]', params: { code: b.code } })} style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 2, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <T tresGras style={{ flex: 1 }}>{client(b)} · {b.code}</T>
              <T tresGras style={{ color: c.vert }}>{euro(b.montantPaye ?? 0)}</T>
            </View>
            <T gris petit>{b.lignes.map((l) => libelleLigne(l)).join(', ')} · retiré</T>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  tuile: { flex: 1, borderRadius: 16, padding: 14, gap: 2 },
  carte: { borderWidth: 1, borderColor: c.ligne, borderRadius: 18, padding: 16, gap: 6, backgroundColor: '#fff' },
  h2: { fontSize: 17, paddingHorizontal: 16, marginTop: 16, marginBottom: 10 },
  bouton: { marginTop: 6, height: 48, borderRadius: 999, backgroundColor: c.marine, alignItems: 'center', justifyContent: 'center' },
});
