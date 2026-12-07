import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bouton, Pastille, T, Vide } from '../../src/components/ui';
import { PORTS } from '../../src/data/demo';
import { distanceKm, euro, kg, nomJour } from '../../src/format';
import { useApp } from '../../src/store';
import { couleurs as c } from '../../src/theme';

// Précommandes des clients (particuliers et pros) : le pêcheur qui a le poisson répond « Je peux fournir »
export default function Precommandes() {
  const app = useApp();
  const e = app.etal(app.e.session?.etalId);
  const liste = app.demandesOuvertes();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.fond }}>
      <View style={{ padding: 16, gap: 4 }}>
        <T tresGras style={{ fontSize: 24 }}>Précommandes</T>
        <T gris>Ce que les clients aimeraient avoir. Vous l’avez ? Touchez « Je peux fournir » : le client est prévenu, il paie et vient le chercher.</T>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 24 }}>
        {!liste.length ? <Vide titre="Aucune précommande en ce moment" texte="Les nouvelles demandes des clients apparaîtront ici." /> : null}
        {liste.map((d) => (
          <View key={d.id} style={{ borderWidth: 1, borderColor: c.ligne, borderRadius: 16, padding: 14, gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <T tresGras style={{ fontSize: 17, flex: 1 }}>{d.espece} · {kg(d.kg)}</T>
              <Pastille texte={nomJour(d.pour)} />
            </View>
            {d.pro
              ? <T>{d.pro.raison} <T gris>({d.pro.type.toLowerCase()}, {d.pro.commune}{e && PORTS[d.pro.commune] ? ' · ' + distanceKm(PORTS[e.port], PORTS[d.pro.commune]) + ' km' : ''})</T></T>
              : <T>{d.auteur === 'Vous' ? 'Vous (essai depuis ce téléphone)' : d.auteur} <T gris>(particulier)</T></T>}
            <T tresGras>Jusqu’à {euro(d.prixMaxKg)}/kg · {euro(d.kg * d.prixMaxKg)} max</T>
            <T gris petit>{d.livraison ? 'Livraison par un chauffeur Pêche Connect : vous préparez, il passe récupérer au port.' : 'Le client vient chercher au port.'}</T>
            {d.note ? <T gris petit>« {d.note} »</T> : null}
            <Bouton titre="Je peux fournir" onPress={() => { if (e) { app.accepterDemande(d.id, e.id); router.navigate('/(pecheur)/reservations'); } }} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
