// Pêcheur : proposer (ou mettre en pause) une initiation à la pêche professionnelle, et répondre aux demandes
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bouton, Chip, EnTete, Stepper, T } from '../src/components/ui';
import { euro } from '../src/format';
import { useApp } from '../src/store';
import { couleurs as c, polices as f } from '../src/theme';

const DUREES = ['2 h', '2 h 30', '3 h', '4 h', '6 h', 'La journée'];

export default function MonInitiation() {
  const app = useApp();
  const deja = app.monInitiation();
  const [titre, setTitre] = useState(deja?.titre ?? '');
  const [description, setDescription] = useState(deja?.description ?? '');
  const [quand, setQuand] = useState(deja?.quand ?? '');
  const [duree, setDuree] = useState(deja?.duree ?? '3 h');
  const [places, setPlaces] = useState(deja?.places ?? 2);
  const [prix, setPrix] = useState(deja?.prixPersonne ?? 50);
  const [age, setAge] = useState(deja?.ageMin ?? 12);
  const [autorise, setAutorise] = useState(!!deja);
  const [actif, setActif] = useState(deja?.actif ?? true);
  const [ok, setOk] = useState(false);
  const demandes = app.demandesInitiationEtal(app.e.session?.etalId);
  const pret = titre.trim().length >= 4 && description.trim().length >= 10 && quand.trim().length >= 3 && autorise;
  const champ = { borderWidth: 1, borderColor: c.ligne, borderRadius: 12, padding: 12, fontFamily: f.normal, fontSize: 15, color: c.texte } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre="Initiation à la pêche" sousTitre="Faites découvrir votre métier, si vous le souhaitez" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        {demandes.length ? (
          <View style={{ gap: 8 }}>
            <T tresGras style={{ fontSize: 17 }}>Demandes reçues</T>
            {demandes.map((d) => (
              <View key={d.id} style={{ borderWidth: 1, borderColor: d.statut === 'envoyee' ? c.marine : c.ligne, borderRadius: 14, padding: 14, gap: 6 }}>
                <T tresGras>{d.client} · {d.personnes} personne{d.personnes > 1 ? 's' : ''}</T>
                {d.message ? <T gris>« {d.message} »</T> : null}
                {d.statut === 'envoyee' ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Bouton titre="Accepter" style={{ flex: 1, height: 44 }} onPress={() => app.repondreInitiation(d.id, true)} />
                    <Bouton clair titre="Refuser" style={{ flex: 1, height: 44 }} onPress={() => app.repondreInitiation(d.id, false)} />
                  </View>
                ) : <T gras style={{ color: d.statut === 'acceptee' ? c.vert : c.gris }}>{d.statut === 'acceptee' ? 'Acceptée : écrivez au client pour fixer la date' : 'Refusée'}</T>}
              </View>
            ))}
          </View>
        ) : null}

        <T tresGras style={{ fontSize: 17, marginTop: demandes.length ? 8 : 0 }}>{deja ? 'Votre initiation' : 'Proposer une initiation'}</T>
        <TextInput value={titre} onChangeText={setTitre} placeholder="Titre, ex. Lever des casiers au petit matin" placeholderTextColor={c.grisClair} maxLength={60} style={champ} />
        <TextInput value={description} onChangeText={setDescription} placeholder="Ce que vous montrez : casiers, DCP, tri de la pêche, règles…" placeholderTextColor={c.grisClair} multiline maxLength={500} style={[champ, { minHeight: 90 }]} />
        <TextInput value={quand} onChangeText={setQuand} placeholder="Quand, ex. le samedi, départ 5 h 30" placeholderTextColor={c.grisClair} maxLength={60} style={champ} />
        <T gris>Durée</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{DUREES.map((d) => <Chip key={d} titre={d} actif={duree === d} onPress={() => setDuree(d)} />)}</View>
        {([['Places', String(places), () => setPlaces(Math.max(1, places - 1)), () => setPlaces(Math.min(6, places + 1))],
          ['Prix / personne', euro(prix), () => setPrix(Math.max(10, prix - 5)), () => setPrix(Math.min(300, prix + 5))],
          ['Âge minimum', age + ' ans', () => setAge(Math.max(6, age - 1)), () => setAge(Math.min(18, age + 1))]] as const).map(([l, v, m, p]) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T>{l}</T><Stepper valeur={v} onMoins={m} onPlus={p} /></View>
        ))}
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: autorise }} onPress={() => setAutorise(!autorise)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: 12, backgroundColor: c.doux }}>
          <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: c.marine, backgroundColor: autorise ? c.marine : '#fff', alignItems: 'center', justifyContent: 'center' }}>
            {autorise ? <T tresGras style={{ color: '#fff', fontSize: 14 }}>✓</T> : null}
          </View>
          <T style={{ flex: 1 }}>Mon bateau et moi sommes autorisés à embarquer des passagers (pescatourisme, Direction de la Mer). Gilets et assurance à bord.</T>
        </Pressable>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: actif }} onPress={() => setActif(!actif)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
          <View style={{ flex: 1 }}><T tresGras>Je partage cette initiation</T><T gris petit>{actif ? 'Visible par les clients' : 'En pause : personne ne la voit'}</T></View>
          <View style={{ width: 52, height: 30, borderRadius: 15, padding: 3, backgroundColor: actif ? c.marine : c.ligne, alignItems: actif ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }} /></View>
        </Pressable>
        <Bouton titre={deja ? 'Enregistrer' : 'Publier mon initiation'} desactive={!pret} onPress={() => { if (app.enregistrerInitiation({ titre: titre.trim(), description: description.trim(), quand: quand.trim(), duree, places, prixPersonne: prix, ageMin: age, actif })) setOk(true); }} />
        {ok ? <T gras style={{ color: c.vert }}>{actif ? 'C’est en ligne : les clients peuvent demander une place.' : 'Enregistré, en pause.'}</T> : null}
        {!autorise ? <T gris petit>Cochez l’autorisation pour publier.</T> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
