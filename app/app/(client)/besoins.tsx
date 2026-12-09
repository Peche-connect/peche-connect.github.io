import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MesPoissons } from '../../src/components/MesPoissons';
import { Bouton, Chip, Pastille, Stepper, T, Vide } from '../../src/components/ui';
import { ESPECES } from '../../src/data/demo';
import { euro, FRAIS_LIVRAISON, jourIso, kg, LIVRAISON_MIN_KG, nomJour } from '../../src/format';
import { useApp } from '../../src/store';
import { couleurs as c, polices as f } from '../../src/theme';

const JOURS_PROPOSES = 8; // aujourd'hui + 7 jours (le serveur accepte jusqu'à 14)

// Précommande : le client dit quel poisson il voudrait, pour quel jour et combien.
// Un pêcheur qui l'a répond « Je peux fournir » : le client est prévenu, règle, puis vient le chercher.
// Pour les pros, c'est leur « besoin » (quantités plus grosses, livraison possible).
export default function Precommande() {
  const app = useApp();
  const s = app.e.session;
  const pro = s?.pro;
  const [espece, setEspece] = useState('Vivaneau');
  const [quantite, setQuantite] = useState(pro ? 10 : 2);
  const [prix, setPrix] = useState(16);
  const [pour, setPour] = useState(jourIso(1));
  const [livrer, setLivrer] = useState(false);
  const [note, setNote] = useState('');
  const [envoye, setEnvoye] = useState(false);
  if (!s) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <Vide titre="Précommandez votre poisson" texte="Choisissez vos poissons préférés : dès qu’un pêcheur en a, vous êtes prévenu. Ou demandez-en pour un jour précis." action="Se connecter" onAction={() => router.push({ pathname: '/connexion', params: { retour: '/besoins' } })} />
    </SafeAreaView>
  );
  const pas = pro ? 1 : 0.5;
  const maxKg = 1000; // pas de limite de kilos pour les particuliers (choix du porteur, 07/12/2026) : seulement un plafond technique
  const livraisonPossible = !!pro && quantite >= LIVRAISON_MIN_KG;
  const mes = app.mesDemandes();
  const jours = Array.from({ length: JOURS_PROPOSES }, (_, i) => jourIso(i));

  const envoyer = () => {
    app.posterDemande({ espece, kg: quantite, prixMaxKg: prix, pour, note: note.trim() || undefined,
      livraison: pro && livrer && livraisonPossible ? { adresse: pro.adresse || pro.raison + ', ' + pro.commune, frais: FRAIS_LIVRAISON } : undefined });
    setNote(''); setEnvoye(true); setTimeout(() => setEnvoye(false), 4000);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.fond }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <T tresGras style={{ fontSize: 24 }}>Précommande</T>
          <T gris>Dites-nous ce que vous aimez : on vous prévient dès qu’un pêcheur l’a{pro ? ' (' + pro.raison + ')' : ''}.</T>
        </View>

        <MesPoissons />

        <View style={{ gap: 2, marginTop: 6 }}>
          <T tresGras style={{ fontSize: 17 }}>Besoin d’un poisson pour un jour précis ?</T>
          <T gris>Un repas, une fête : demandez-le, un pêcheur qui l’a vous répond.</T>
        </View>

        <View style={st.carte}>
          <T gras>1. Quel poisson ?</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {ESPECES.map((x) => <Chip key={x} titre={x} actif={espece === x} onPress={() => setEspece(x)} />)}
          </ScrollView>

          <T gras>2. Pour quel jour ?</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {jours.map((j) => <Chip key={j} titre={nomJour(j)} actif={pour === j} onPress={() => setPour(j)} />)}
          </ScrollView>

          <View style={st.ligne}>
            <T gras style={{ flex: 1 }}>3. Combien ?</T>
            <Stepper valeur={kg(quantite)} onMoins={() => setQuantite((q) => Math.max(pas, q - pas))} onPlus={() => setQuantite((q) => Math.min(maxKg, q + pas))} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            {(pro ? [5, 10, 20, 50] : [1, 2, 3, 5]).map((x) => <Chip key={x} titre={x + ' kg'} actif={quantite === x} onPress={() => setQuantite(x)} />)}
          </View>

          <View style={st.ligne}>
            <T gras style={{ flex: 1 }}>Prix maximum</T>
            <Stepper valeur={euro(prix) + '/kg'} onMoins={() => setPrix((p) => Math.max(1, p - 0.5))} onPlus={() => setPrix((p) => p + 0.5)} />
          </View>

          {pro ? (
            <>
              <T gras>Retrait ou livraison</T>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Choix titre="Je viens chercher" detail="Au port du pêcheur" actif={!livrer || !livraisonPossible} onPress={() => setLivrer(false)} />
                <Choix titre="Livraison" detail={livraisonPossible ? 'Par chauffeur · ' + euro(FRAIS_LIVRAISON) : 'Dès ' + LIVRAISON_MIN_KG + ' kg'} actif={livrer && livraisonPossible} desactive={!livraisonPossible} onPress={() => setLivrer(true)} />
              </View>
            </>
          ) : null}
          <TextInput value={note} onChangeText={setNote} placeholder="Une précision ? (facultatif) : taille, coupe…" placeholderTextColor={c.grisClair} style={st.champ} />
          <T gris petit>Au plus {euro(quantite * prix + (livrer && livraisonPossible ? FRAIS_LIVRAISON : 0))}. Rien n’est payé maintenant : vous réglez quand un pêcheur accepte, au poids réel.</T>
          <Bouton titre="Envoyer ma précommande" onPress={envoyer} />
          {envoye ? <T gras style={{ color: c.vert }}>C’est envoyé ! Les pêcheurs la voient, vous serez prévenu.</T> : null}
        </View>

        <T tresGras style={{ fontSize: 17 }}>Mes précommandes</T>
        {!mes.length ? <T gris>Aucune pour l’instant.</T> : null}
        {mes.map((d) => {
          const e = d.etalId ? app.etal(d.etalId) : undefined;
          const accepte = d.statut === 'acceptee';
          return (
            <View key={d.id} style={[st.carte, { gap: 6 }, accepte ? { borderColor: c.marine, borderWidth: 2 } : null]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <T tresGras style={{ flex: 1 }}>{d.espece} · {kg(d.kg)}</T>
                <Pastille texte={d.statut === 'ouverte' ? 'On cherche…' : accepte ? 'Trouvé !' : 'Annulée'} style={{ backgroundColor: accepte ? '#dff3ea' : c.doux }} />
              </View>
              <T gris petit>{nomJour(d.pour)} · jusqu’à {euro(d.prixMaxKg)}/kg{d.livraison ? ' · livraison' : ''}</T>
              {accepte && e ? (
                <Pressable onPress={() => router.push({ pathname: '/bon/[code]', params: { code: d.bon! } })} style={{ backgroundColor: c.marine, borderRadius: 12, padding: 12 }}>
                  <T tresGras style={{ color: '#fff' }}>{e.pecheur} ({e.port}) l’a pour vous</T>
                  <T style={{ color: '#fff' }}>Réglez et récupérez-le · bon {d.bon} ›</T>
                </Pressable>
              ) : null}
              {d.statut === 'ouverte' ? <Pressable onPress={() => app.annulerDemande(d.id)}><T gras gris style={{ textDecorationLine: 'underline' }}>Annuler</T></Pressable> : null}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function Choix({ titre, detail, actif, desactive, onPress }: { titre: string; detail: string; actif: boolean; desactive?: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={desactive} onPress={onPress} style={{ flex: 1, borderRadius: 12, padding: 12, borderWidth: actif ? 2 : 1, borderColor: actif ? c.marine : c.ligne, backgroundColor: actif ? c.doux : '#fff', opacity: desactive ? 0.45 : 1 }}>
      <T tresGras>{titre}</T><T gris petit>{detail}</T>
    </Pressable>
  );
}

const st = StyleSheet.create({
  carte: { borderWidth: 1, borderColor: c.ligne, borderRadius: 16, padding: 14, gap: 12 },
  ligne: { flexDirection: 'row', alignItems: 'center' },
  champ: { minHeight: 48, borderRadius: 12, backgroundColor: c.doux, paddingHorizontal: 14, fontSize: 15, fontFamily: f.normal, color: c.texte },
});
