// Toutes les initiations à la pêche professionnelle proposées par les pêcheurs
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CarteInitiation } from '../src/components/Initiation';
import { Apparition } from '../src/components/Mouvement';
import { EnTete, T, Vide } from '../src/components/ui';
import { useGrille } from '../src/ecran';
import { useApp } from '../src/store';
import { couleurs as c } from '../src/theme';

export default function Initiations() {
  const app = useApp();
  const { grand } = useGrille();
  const liste = app.initiationsOuvertes();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre="Initiation à la pêche" sousTitre="Embarquez avec un pêcheur professionnel" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <T>Des pêcheurs de Pêche Connect vous emmènent découvrir leur métier : relever les casiers, pêcher sur DCP, trier la pêche, connaître les règles. Chaque pêcheur choisit s’il propose une sortie, quand et pour combien de personnes.</T>
        <View style={{ backgroundColor: c.doux, borderRadius: 12, padding: 12 }}>
          <T gris petit>Embarquer des passagers sur un bateau de pêche (pescatourisme) demande une autorisation de la Direction de la Mer. Seuls les pêcheurs qui l’ont peuvent proposer une sortie.</T>
        </View>
        {!liste.length ? <Vide titre="Pas encore d’initiation" texte="Les pêcheurs qui le souhaitent pourront bientôt proposer des sorties découverte." /> : null}
        <View style={[{ gap: 14 }, grand && { flexDirection: 'row', flexWrap: 'wrap' }]}>
          {liste.map((i, k) => <Apparition key={i.id} delai={k * 90}><CarteInitiation ini={i} largeur={grand ? 250 : 358} /></Apparition>)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
