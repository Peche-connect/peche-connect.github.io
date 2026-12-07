// Page publique « Devenir pêcheur partenaire » : à montrer aux pêcheurs sur le port (lien ou QR).
// Les montants (commission) ne sont pas encore décidés : rien de chiffré ici.
import { router } from 'expo-router';
import { Image, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ouvrirPageSite, PiedDePage } from '../src/components/Vitrine';
import { Bouton, EnTete, T } from '../src/components/ui';
import { useGrandEcran } from '../src/ecran';
import { couleurs as c, polices as f } from '../src/theme';

const AVANTAGES = [
  ['Vendu avant d’accoster', 'Annoncez votre sortie : les clients réservent pendant que vous êtes en mer.'],
  ['Payé à coup sûr', 'La carte du client est bloquée à la réservation. Plus de « je passe tout à l’heure » qui ne vient jamais.'],
  ['Vous restez le patron', 'Vos prix, vos quantités, votre point de vente. Vous vendez au poids réel, pesé devant le client.'],
  ['Une minute pour publier', 'Une photo, les espèces, les kilos : vos prix de la veille sont déjà remplis.'],
] as const;

const ETAPES = [
  ['Je m’inscris', 'Prénom, port, bateau et numéro de marin. L’équipe vérifie votre dossier.'],
  ['J’ouvre mon compte de paiement', 'Une fois, avec Stripe : pièce d’identité et RIB. On peut vous accompagner sur le port.'],
  ['Je publie mon arrivage', 'Les clients des environs sont prévenus et réservent.'],
  ['Je pèse et je remets', 'Le client montre son code, vous pesez : l’argent part sur votre compte.'],
] as const;

export default function DevenirPecheur() {
  const grand = useGrandEcran();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre="Pêcheurs partenaires" />
      <ScrollView contentContainerStyle={{ gap: 22, paddingBottom: 0 }}>
        <View style={{ marginHorizontal: 16, backgroundColor: c.marine, borderRadius: 18, padding: 20, paddingRight: grand ? 220 : 20, minHeight: 200, overflow: 'hidden', gap: 10 }}>
          <Image source={require('../assets/ambiance/port-bandeau.jpg')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="Yoles de pêcheurs au port" />
          <Image source={require('../assets/ambiance/voile-marine.png')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} resizeMode="stretch" />
          <T style={{ fontFamily: f.logo, color: '#fff', fontSize: grand ? 46 : 38, lineHeight: grand ? 46 : 38, letterSpacing: 1, maxWidth: grand ? undefined : '62%' }}>VENDEZ VOTRE PÊCHE AVANT MÊME D’ACCOSTER</T>
          <T style={{ color: 'rgba(255,255,255,0.85)', lineHeight: 21, maxWidth: grand ? undefined : '62%' }}>Pêche Connect met les pêcheurs professionnels des Antilles françaises en relation directe avec les particuliers et les restaurants des environs.</T>
          <Image source={require('../assets/personnage/hd/salut.png')} resizeMode="contain" accessibilityIgnoresInvertColors
            style={{ position: 'absolute', right: grand ? 30 : -14, bottom: -10, width: grand ? 200 : 140, height: grand ? 218 : 153 }} />
        </View>

        <View style={{ marginHorizontal: 16, gap: 12 }}>
          <T tresGras style={{ fontSize: 19 }}>Ce que ça change pour vous</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {AVANTAGES.map(([t, x]) => (
              <View key={t} style={{ width: grand ? '48%' : '100%', flexGrow: 1, backgroundColor: c.doux, borderRadius: 14, padding: 14, gap: 4 }}>
                <T tresGras style={{ color: c.marine, fontSize: 16 }}>{t}</T>
                <T style={{ lineHeight: 20 }}>{x}</T>
              </View>
            ))}
          </View>
        </View>

        <View style={{ marginHorizontal: 16, gap: 10 }}>
          <T tresGras style={{ fontSize: 19 }}>Comment je commence</T>
          {ETAPES.map(([t, x], i) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.marine, alignItems: 'center', justifyContent: 'center' }}>
                <T style={{ fontFamily: f.logo, color: '#fff', fontSize: 20, lineHeight: 22 }}>{i + 1}</T>
              </View>
              <View style={{ flex: 1, gap: 2, paddingTop: 2 }}><T tresGras>{t}</T><T gris style={{ lineHeight: 20 }}>{x}</T></View>
            </View>
          ))}
        </View>

        <View style={{ marginHorizontal: 16, borderWidth: 1, borderColor: c.ligne, borderRadius: 14, padding: 16, gap: 6 }}>
          <T tresGras style={{ fontSize: 16 }}>À préparer</T>
          <T style={{ lineHeight: 21 }}>Votre numéro de marin · le nom et l’immatriculation du bateau · une pièce d’identité · un RIB · un téléphone avec Internet.</T>
          <T gris petit style={{ lineHeight: 19 }}>Pêche Connect se rémunère par une commission sur les ventes réalisées dans l’appli, présentée avant votre inscription définitive.</T>
        </View>

        <View style={{ marginHorizontal: 16, flexDirection: grand ? 'row' : 'column', gap: 10 }}>
          <Bouton titre="Je m’inscris comme pêcheur" onPress={() => router.push('/connexion')} style={grand ? { flex: 1 } : undefined} />
          <Bouton clair titre="Être rappelé au lancement" onPress={() => ouvrirPageSite('/lancement#inscription')} style={grand ? { flex: 1 } : undefined} />
        </View>
        <PiedDePage />
      </ScrollView>
    </SafeAreaView>
  );
}
