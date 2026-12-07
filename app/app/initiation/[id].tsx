// Fiche d'une initiation : détail, puis demande de place (le pêcheur accepte ou refuse)
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Apparition } from '../../src/components/Mouvement';
import { Bouton, EnTete, Stepper, T, Vide } from '../../src/components/ui';
import { euro } from '../../src/format';
import { useApp } from '../../src/store';
import { couleurs as c, polices as f } from '../../src/theme';

export default function FicheInitiation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const ini = app.e.initiations.find((i) => i.id === id);
  const [personnes, setPersonnes] = useState(1);
  const [message, setMessage] = useState('');
  if (!ini) return <SafeAreaView style={{ flex: 1 }}><EnTete titre="Initiation" /><Vide titre="Initiation introuvable" texte="Le pêcheur l’a peut-être mise en pause." /></SafeAreaView>;
  const demande = app.maDemandeInitiation(ini.id);
  const etat = demande?.statut === 'acceptee' ? 'Acceptée : ' + ini.pecheur + ' vous écrit pour fixer la date.' : demande?.statut === 'refusee' ? 'Pas possible cette fois. Essayez une autre date ou un autre pêcheur.' : 'Demande envoyée : ' + ini.pecheur + ' vous répond dans l’appli.';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre="Initiation à la pêche" sousTitre={'Avec ' + ini.pecheur + ' · ' + ini.port} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={{ backgroundColor: c.marine, padding: 18, gap: 4 }}>
          <T gras style={{ color: 'rgba(255,255,255,0.8)' }}>{ini.bateau}</T>
          <T style={{ fontFamily: f.logo, color: '#fff', fontSize: 40, lineHeight: 42 }}>{ini.port.toUpperCase()}</T>
          <T tresGras style={{ color: '#fff', fontSize: 20 }}>{ini.titre}</T>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <T>{ini.description}</T>
          <View style={{ borderWidth: 1, borderColor: c.ligne, borderRadius: 14, padding: 14, gap: 6 }}>
            {[['Quand', ini.quand], ['Durée', ini.duree], ['Places', ini.places + ' personne' + (ini.places > 1 ? 's' : '') + ' maximum'], ['Âge', 'dès ' + ini.ageMin + ' ans'], ['Prix', euro(ini.prixPersonne) + ' par personne']].map(([a, b]) => (
              <View key={a} style={{ flexDirection: 'row', gap: 10 }}><T gris style={{ width: 70 }}>{a}</T><T tresGras style={{ flex: 1 }}>{b}</T></View>
            ))}
          </View>
          <T gris petit>Gilets de sauvetage fournis. La sortie peut être reportée si la mer est mauvaise. Vous ne payez qu’une fois la date confirmée par le pêcheur.</T>
          {demande ? (
            <Apparition>
              <View style={{ borderRadius: 14, padding: 14, gap: 4, backgroundColor: demande.statut === 'acceptee' ? '#dff3ea' : c.doux }}>
                <T tresGras>{demande.personnes} personne{demande.personnes > 1 ? 's' : ''}</T>
                <T>{etat}</T>
              </View>
            </Apparition>
          ) : app.e.session && app.e.session.role !== 'pecheur' ? (
            <View style={{ gap: 10 }}>
              <T tresGras style={{ fontSize: 17 }}>Demander une place</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T>Nombre de personnes</T>
                <Stepper valeur={String(personnes)} onMoins={() => setPersonnes(Math.max(1, personnes - 1))} onPlus={() => setPersonnes(Math.min(ini.places, personnes + 1))} />
              </View>
              <TextInput value={message} onChangeText={setMessage} placeholder={'Un mot pour ' + ini.pecheur + ' (facultatif)'} placeholderTextColor={c.grisClair} multiline maxLength={300}
                style={{ minHeight: 70, borderWidth: 1, borderColor: c.ligne, borderRadius: 12, padding: 12, fontFamily: f.normal, fontSize: 15, color: c.texte }} />
              <Bouton titre={'Envoyer ma demande · ' + euro(ini.prixPersonne * personnes)} onPress={() => app.demanderInitiation(ini.id, personnes, message)} />
            </View>
          ) : !app.e.session ? (
            <Bouton titre="Se connecter pour demander une place" onPress={() => router.push({ pathname: '/connexion', params: { retour: '/initiation/' + ini.id } })} />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
