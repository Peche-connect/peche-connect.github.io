// Blocs « vitrine » de l'accueil : comment ça marche, garanties, pied de page.
// Pas de pictogrammes (choix du porteur) : le pêcheur Pêche Connect et du texte.
import { router } from 'expo-router';
import { Image, Linking, Platform, Pressable, View } from 'react-native';
import { useGrandEcran } from '../ecran';
import { SOCIETE } from '../societe';
import { couleurs as c, polices as f } from '../theme';
import { Logo, T } from './ui';

// Lien vers une page statique du site (/lancement) : en dehors de l'appli, donc chargement normal
export function ouvrirPageSite(chemin: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.href = chemin;
  else Linking.openURL('https://peche-connect.github.io' + chemin);
}

const ETAPES = [
  { n: '1', titre: 'Réservez', texte: 'Choisissez votre poisson sur l’étal d’un pêcheur près de chez vous, même avant son retour de mer.', img: require('../../assets/personnage/hd/tend.png') },
  { n: '2', titre: 'Payez', texte: 'Votre carte est seulement bloquée. Vous payez le poids réel, pesé devant vous ; le reste est libéré.', img: require('../../assets/personnage/hd/pouce-ok.png') },
  { n: '3', titre: 'Récupérez', texte: 'Au port ou à l’anse, avec votre code de retrait. Le poisson du jour, sans intermédiaire.', img: require('../../assets/personnage/hd/paquet.png') },
];

export function CommentCaMarche() {
  const grand = useGrandEcran();
  return (
    <View style={{ marginHorizontal: 16, gap: 12 }}>
      <T tresGras style={{ fontSize: 19 }}>Comment ça marche</T>
      <View style={{ flexDirection: grand ? 'row' : 'column', gap: 12 }}>
        {ETAPES.map((e) => (
          <View key={e.n} style={{ flex: grand ? 1 : undefined, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.doux, borderRadius: 16, padding: 14, overflow: 'hidden' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T style={{ fontFamily: f.logo, fontSize: 30, lineHeight: 30, color: c.marine, letterSpacing: 1 }}>{e.n}. {e.titre.toUpperCase()}</T>
              <T style={{ lineHeight: 20 }}>{e.texte}</T>
            </View>
            <Image source={e.img} style={{ width: 78, height: 92 }} resizeMode="contain" accessibilityIgnoresInvertColors />
          </View>
        ))}
      </View>
    </View>
  );
}

const GARANTIES = [
  { titre: 'Pêcheurs professionnels vérifiés', texte: 'Numéro de marin et bateau contrôlés par l’équipe avant toute vente.' },
  { titre: 'Paiement sécurisé', texte: 'Par Stripe. Votre numéro de carte n’est jamais enregistré chez nous.' },
  { titre: 'Payé au poids réel', texte: 'Le montant exact est encaissé à la pesée, pas un centime de plus.' },
  { titre: 'Tout est indiqué', texte: 'Espèce, zone de pêche, engin et bateau, sur l’étal et sur votre bon.' },
];

export function Garanties() {
  const grand = useGrandEcran();
  return (
    <View style={{ marginHorizontal: 16, backgroundColor: c.marine, borderRadius: 18, padding: 18, gap: 14 }}>
      <T tresGras style={{ color: '#fff', fontSize: 19 }}>Achetez en confiance</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {GARANTIES.map((g) => (
          <View key={g.titre} style={{ width: grand ? '23%' : '100%', flexGrow: 1, borderLeftWidth: 3, borderLeftColor: 'rgba(255,255,255,0.35)', paddingLeft: 12, gap: 3 }}>
            <T tresGras style={{ color: '#fff' }}>{g.titre}</T>
            <T style={{ color: 'rgba(255,255,255,0.82)', lineHeight: 20 }} petit>{g.texte}</T>
          </View>
        ))}
      </View>
    </View>
  );
}

function Lien({ titre, onPress }: { titre: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={(e) => [{ paddingVertical: 4 }, (e as { hovered?: boolean }).hovered && { opacity: 0.7 }]}>
      <T style={{ color: c.texte }}>{titre}</T>
    </Pressable>
  );
}

export function PiedDePage() {
  const grand = useGrandEcran();
  const colonne = (titre: string, liens: [string, () => void][]) => (
    <View style={{ gap: 6, minWidth: 180, flex: grand ? 1 : undefined }}>
      <T tresGras gris petit style={{ textTransform: 'uppercase', letterSpacing: 1 }}>{titre}</T>
      {liens.map(([t, a]) => <Lien key={t} titre={t} onPress={a} />)}
    </View>
  );
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: c.ligne, backgroundColor: c.doux, paddingHorizontal: 16, paddingTop: 24, paddingBottom: 28, gap: 22 }}>
      <View style={{ flexDirection: grand ? 'row' : 'column', gap: grand ? 32 : 22 }}>
        <View style={{ gap: 10, flex: grand ? 1.3 : undefined }}>
          <Logo taille={26} />
          <T gris style={{ lineHeight: 20, maxWidth: 320 }}>Le poisson du jour des pêcheurs professionnels des Antilles françaises. Réservez. Payez. Récupérez.</T>
        </View>
        {colonne('Pêche Connect', [
          ['Comment ça marche', () => ouvrirPageSite('/lancement')],
          ['Devenir pêcheur partenaire', () => router.push('/pecheurs')],
          ['Initiation à la pêche', () => router.push('/initiations')],
          ['Restaurants et poissonneries', () => ouvrirPageSite('/lancement#t-restos')],
          ['Être prévenu du lancement', () => ouvrirPageSite('/lancement#inscription')],
        ])}
        {colonne('Informations', [
          ['Mentions légales', () => router.push('/legal/mentions')],
          ['Confidentialité', () => router.push('/legal/confidentialite')],
          ['Conditions générales', () => router.push('/legal/conditions')],
          ['Nous écrire', () => Linking.openURL('mailto:' + SOCIETE.contact)],
        ])}
      </View>
      <T gris petit>© {new Date().getFullYear()} Pêche Connect · Martinique · Guadeloupe · Saint-Martin · Saint-Barthélemy</T>
    </View>
  );
}
