import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bouton, Chip, Logo, T } from '../src/components/ui';
import { ChoixPortChips } from '../src/components/ChoixPortChips';
import { MODE_DEMO, useApp } from '../src/store';
import { couleurs as c, polices as f } from '../src/theme';
import { siretValide } from '../src/siret';
import type { InfosPro } from '../src/types';

const TYPES: InfosPro['type'][] = ['Restaurant', 'Poissonnerie', 'Revendeur', 'Traiteur'];

// Inscription des clients professionnels : établissement + SIRET (pour les factures)
export default function InscriptionPro() {
  const app = useApp();
  const { tel } = useLocalSearchParams<{ tel?: string }>();
  const [prenom, setPrenom] = useState('');
  const [raison, setRaison] = useState('');
  const [type, setType] = useState<InfosPro['type']>('Restaurant');
  const [siret, setSiret] = useState('');
  const [commune, setCommune] = useState('Le Robert');
  const [adresse, setAdresse] = useState('');
  const [numeroAcheteur, setNumeroAcheteur] = useState(''); // enregistrement de premier acheteur (notes de vente)
  const numeroOk = /^[A-Z0-9][A-Z0-9/ -]{2,29}$/.test(numeroAcheteur.trim().toUpperCase());
  const chiffres = siret.replace(/\D/g, '');
  const siretOk = siretValide(chiffres);
  const complet = prenom.trim() && raison.trim() && siretOk && numeroOk;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Logo taille={30} />
        <View style={{ gap: 6 }}>
          <T tresGras style={{ fontSize: 24 }}>Compte professionnel</T>
          <T gris>Facture et note de vente à chaque achat.</T>
        </View>
        <Champ libelle="Votre prénom" valeur={prenom} onChange={setPrenom} exemple="Ex. Nathalie" />
        <Champ libelle="Nom de l’établissement" valeur={raison} onChange={setRaison} exemple="Ex. Restaurant Le Ti Lagon" />
        <View style={{ gap: 8 }}>
          <T gras>Type d’activité</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TYPES.map((t) => <Chip key={t} titre={t} actif={type === t} onPress={() => setType(t)} />)}</View>
        </View>
        <View style={{ gap: 6 }}>
          <T gras>Numéro SIRET (14 chiffres)</T>
          <TextInput value={siret} onChangeText={(v) => setSiret(v.replace(/[^\d ]/g, '').slice(0, 17))} placeholder="Ex. 123 456 789 00015" keyboardType="number-pad" style={st.champ} />
          {chiffres.length === 14 && !siretOk ? <T style={{ color: c.alerte }}>Ce numéro SIRET n’existe pas : vérifiez les chiffres.</T> : null}
        </View>
        <View style={{ gap: 6 }}>
          <T gras>Numéro d’enregistrement d’acheteur</T>
          <TextInput value={numeroAcheteur} onChangeText={(v) => setNumeroAcheteur(v.toUpperCase().slice(0, 30))} placeholder="Ex. 972-PA-0123" autoCapitalize="characters" style={st.champ} accessibilityLabel="Numéro d’enregistrement d’acheteur" />
          <T gris petit>Celui de premier acheteur de produits de la pêche.</T>
        </View>
        <View style={{ gap: 8 }}>
          <T gras>Commune de l’établissement</T>
          <ChoixPortChips valeur={commune} onChoisir={setCommune} />
        </View>
        <Champ libelle="Adresse de livraison (facultatif)" valeur={adresse} onChange={setAdresse} exemple="Ex. 12 rue Schoelcher, Le Robert" />
        <Bouton titre="Créer mon compte pro" desactive={!complet}
          onPress={async () => { await app.connecterPro(tel ?? '', prenom.trim(), { raison: raison.trim(), type, siret: siret.replace(/\D/g, ''), commune, adresse: adresse.trim() || undefined, numeroAcheteur: numeroAcheteur.trim().toUpperCase() }); router.replace(MODE_DEMO ? '/(client)' : '/'); }} />
        <Bouton clair titre="Retour" onPress={() => router.replace('/connexion')} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Champ({ libelle, valeur, onChange, exemple }: { libelle: string; valeur: string; onChange: (v: string) => void; exemple: string }) {
  return (
    <View style={{ gap: 6 }}>
      <T gras>{libelle}</T>
      <TextInput value={valeur} onChangeText={onChange} placeholder={exemple} style={st.champ} />
    </View>
  );
}

const st = StyleSheet.create({
  champ: { height: 52, borderRadius: 12, backgroundColor: c.doux, paddingHorizontal: 16, fontSize: 16, fontFamily: f.gras, color: c.texte },
});
