import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BanniereInstaller } from '../../src/components/BanniereInstaller';
import { CarteInitiation } from '../../src/components/Initiation';
import { CarteEtal } from '../../src/components/CarteEtal';
import { SortiesAnnoncees } from '../../src/components/Sorties';
import { Apparition, Bulle, MotsQuiMontent } from '../../src/components/Mouvement';
import { CommentCaMarche, Garanties, ouvrirPageSite, PiedDePage } from '../../src/components/Vitrine';
import { IcCompte, IcLoupe } from '../../src/components/icones';
import { Chip, Feuille, Logo, Rond, T, Vide } from '../../src/components/ui';
import { FILTRES, PORTS } from '../../src/data/demo';
import { disponible } from '../../src/formats';
import { useGrille } from '../../src/ecran';
import { useApp } from '../../src/store';
import { couleurs as c, polices as f } from '../../src/theme';

export default function Accueil() {
  const app = useApp();
  const [filtre, setFiltre] = useState('Tout');
  const [q, setQ] = useState('');
  const [choixCommune, setChoixCommune] = useState(false);
  const { grand, largeurCarte, ecart } = useGrille();
  // téléphone : défilement de côté ; ordinateur : grille de cartes
  const rangee = (etals: typeof app.e.etals) => grand
    ? <View style={[st.grille, { gap: ecart }]}>{etals.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 6) * 90}><CarteEtal etal={e} largeur={largeurCarte} /></Apparition>)}</View>
    : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>{etals.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 6) * 90}><CarteEtal etal={e} /></Apparition>)}</ScrollView>;

  const liste = useMemo(() => app.e.etals.filter((e) => {
    if (filtre === 'Moins d’1 h' && !app.frais(e)) return false;
    if (filtre !== 'Tout' && filtre !== 'Moins d’1 h' && !e.produits.some((p) => p.espece.startsWith(filtre) && disponible(p))) return false;
    const t = q.trim().toLowerCase();
    if (t && !(e.pecheur + ' ' + e.port + ' ' + e.produits.map((p) => p.espece).join(' ')).toLowerCase().includes(t)) return false;
    return e.produits.length > 0;
  }).sort((a, b) => app.km(a) - app.km(b)), [app, filtre, q]);
  const recents = liste.filter(app.frais);
  // le dernier pêcheur rentré (débarqué avant « maintenant »)
  const dernier = app.e.etals.filter((x) => x.produits.length && x.debarque <= app.e.horloge).sort((a, b) => b.debarque - a.debarque)[0];
  const accueilPlein = filtre === 'Tout' && !q;
  // sur l'accueil, la grande liste ne répète pas les étals déjà montrés dans « Arrivé il y a moins d'une heure »
  const montrerRecents = recents.length > 0 && filtre !== 'Moins d’1 h';
  const autres = accueilPlein && montrerRecents ? liste.filter((x) => !app.frais(x)) : liste;
  const initiations = app.initiationsOuvertes();
  const favoris = app.e.etals.filter((x) => app.e.favoris.includes(x.id));
  // « Mes poissons préférés » arrivés aujourd'hui (encore disponibles)
  const aimes = app.e.suivis;
  const mesPoissons = aimes.length ? liste.filter((x) => x.produits.some((p) => aimes.includes(p.espece) && disponible(p))) : [];
  const lesquels = (x: typeof liste[number]) => [...new Set(x.produits.filter((p) => aimes.includes(p.espece) && disponible(p)).map((p) => p.espece))].join(', ');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.fond }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 10, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {grand ? null : <Logo />}
            {grand ? null : <Pressable accessibilityRole="button" onPress={() => setChoixCommune(true)}>
              <T gris petit>Retrait près de</T>
              <T tresGras style={{ fontSize: 17 }}>{app.e.commune} ▾</T>
            </Pressable>}
          </View>
          {grand ? null : app.e.session ? <Rond label="Mon compte" onPress={() => router.push('/compte')}><IcCompte /></Rond>
            : <Pressable accessibilityRole="button" onPress={() => router.push('/connexion')} style={{ backgroundColor: c.doux, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9 }}><T tresGras style={{ fontSize: 13 }}>{app.e.profilIncomplet ? 'Terminer l’inscription' : 'Se connecter'}</T></Pressable>}
        </View>
        <View style={st.recherche}>
          <IcLoupe couleur={c.gris} taille={18} />
          <TextInput value={q} onChangeText={setQ} placeholder="Thon, vivaneau, un port…" placeholderTextColor={c.grisClair} style={st.champ} accessibilityLabel="Rechercher" />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }} style={{ flexGrow: 0, flexShrink: 0, minHeight: 62 }}>
        {FILTRES.map((x) => <Chip key={x} titre={x} actif={filtre === x} onPress={() => setFiltre(x)} />)}
      </ScrollView>
      <ScrollView contentContainerStyle={{ paddingBottom: 0, gap: 20 }}>
        {filtre === 'Tout' && !q ? <BanniereInstaller /> : null}
        {filtre === 'Tout' && !q ? (
          <View style={[st.bandeau, grand && st.bandeauGrand]}>
            <View style={{ width: grand ? '68%' : '60%', gap: 8 }}>
              <MotsQuiMontent texte="Le poisson du jour, en direct des pêcheurs" style={{ color: '#fff', fontSize: grand ? 30 : 21, lineHeight: grand ? 35 : 25 }} />
              <Apparition delai={650} decalage={8}>
                <T gras style={{ color: 'rgba(255,255,255,0.88)', fontSize: grand ? 16 : 14 }}>{liste.length} étals ouverts ce matin{grand ? ' · Réservez. Payez. Récupérez.' : ''}</T>
              </Apparition>
              {dernier ? (
                <Apparition delai={900} decalage={8} style={{ alignSelf: 'flex-start' }}>
                  <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/etal/[id]', params: { id: dernier.id } })} style={st.pastille}>
                    <T tresGras style={{ fontSize: 12.5, color: c.texte }}>Dernier arrivage {app.depuis(dernier)} · {dernier.pecheur}, {dernier.port}</T>
                  </Pressable>
                </Apparition>
              ) : null}
              <Apparition delai={1100} decalage={6} style={{ alignSelf: 'flex-start' }}>
                <Pressable accessibilityRole="link" onPress={() => ouvrirPageSite('/lancement')} hitSlop={8} style={{ backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 2 }}>
                  <T tresGras style={{ color: c.marine, fontSize: 13.5 }}>Découvrir le projet ›</T>
                </Pressable>
              </Apparition>
            </View>
            <Image source={require('../../assets/personnage/poisson-fier.png')} style={grand ? st.persoGrand : st.perso} resizeMode="contain" accessibilityLabel="Le pêcheur montre fièrement un vivaneau" />
            <Bulle texte="Pêché ce matin !" style={grand ? { right: 170, top: 18 } : { right: 10, top: 8 }} />
          </View>
        ) : null}
        {!liste.length ? (
          <Vide titre="Aucun étal ne correspond" texte="Essayez un autre poisson ou effacez la recherche." action="Tout afficher" onAction={() => { setFiltre('Tout'); setQ(''); }} />
        ) : (
          <>
            {filtre === 'Tout' && !q && mesPoissons.length ? (
              <View style={{ gap: 10 }}>
                <T tresGras style={st.h2}>Vos poissons préférés sont arrivés</T>
                <T gris numberOfLines={2} style={{ paddingHorizontal: 16, marginTop: -6 }}>{mesPoissons.slice(0, 2).map((x) => lesquels(x) + ' chez ' + x.pecheur).join(' · ')}</T>
                {rangee(mesPoissons)}
              </View>
            ) : null}
            {filtre === 'Tout' && !q && favoris.length ? (
              <View style={{ gap: 10 }}>
                <T tresGras style={st.h2}>Mes pêcheurs</T>
                {rangee(favoris)}
              </View>
            ) : null}
            {filtre === 'Tout' && !q ? <SortiesAnnoncees titre={st.h2} /> : null}
            {filtre === 'Tout' && !q && !app.e.suivis.length ? (
              // « Mes poissons préférés » : une seule carte, tant que le client n'en a choisi aucun
              <Pressable accessibilityRole="link" onPress={() => router.navigate('/(client)/besoins')}
                style={{ marginHorizontal: 16, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.ligne, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T tresGras style={{ fontSize: 16 }}>Quels poissons aimez-vous ?</T>
                  <T gris>Choisissez-les : on vous prévient dès qu’un pêcheur en a.</T>
                </View>
                <T tresGras style={{ color: c.marine, fontSize: 20 }}>›</T>
              </Pressable>
            ) : null}
            {filtre === 'Tout' && !q && initiations.length ? (
              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingRight: 16 }}>
                  <T tresGras style={st.h2}>Initiation à la pêche</T>
                  <Pressable accessibilityRole="link" onPress={() => router.push('/initiations')}><T tresGras style={{ color: c.marine }}>Tout voir ›</T></Pressable>
                </View>
                <T gris style={{ paddingHorizontal: 16, marginTop: -6 }}>Embarquez avec un pêcheur pour découvrir son métier.</T>
                {grand ? <View style={[st.grille, { gap: ecart }]}>{initiations.map((i, k) => <Apparition key={i.id} delai={k * 90}><CarteInitiation ini={i} largeur={largeurCarte} /></Apparition>)}</View>
                  : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>{initiations.map((i, k) => <Apparition key={i.id} delai={k * 90}><CarteInitiation ini={i} /></Apparition>)}</ScrollView>}
              </View>
            ) : null}
            {montrerRecents ? (
              <View style={{ gap: 10 }}>
                <T tresGras style={st.h2}>Arrivé il y a moins d’une heure</T>
                {rangee(recents)}
              </View>
            ) : null}
            <View style={{ gap: 10 }}>
              <T tresGras style={st.h2}>{accueilPlein ? (autres.length === liste.length ? 'Tous les étals du jour' : 'Les autres étals du jour') : liste.length + ' étal' + (liste.length > 1 ? 's' : '') + ' trouvé' + (liste.length > 1 ? 's' : '')}</T>
              {grand ? <View style={[st.grille, { gap: ecart, rowGap: 22 }]}>{autres.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 6) * 90}><CarteEtal etal={e} largeur={largeurCarte} /></Apparition>)}</View>
                : <View style={{ paddingHorizontal: 16, gap: 18 }}>{autres.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 4) * 90}><CarteEtal etal={e} large /></Apparition>)}</View>}
            </View>
          </>
        )}
        {filtre === 'Tout' && !q ? <><CommentCaMarche /><Garanties /></> : null}
        <PiedDePage />
      </ScrollView>
      <Feuille visible={choixCommune} onFermer={() => setChoixCommune(false)} titre="Retrait près de…">
        {Object.keys(PORTS).map((p) => (
          <Pressable key={p} onPress={() => { app.choisirCommune(p); setChoixCommune(false); }} style={st.option}>
            <T tresGras style={{ flex: 1 }}>{p}</T>{app.e.commune === p ? <T tresGras>✓</T> : null}
          </Pressable>
        ))}
      </Feuille>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  bandeau: { marginHorizontal: 16, minHeight: 200, borderRadius: 18, paddingLeft: 18, paddingVertical: 18, justifyContent: 'center', overflow: 'hidden', backgroundColor: c.marine },
  bandeauGrand: { minHeight: 200, paddingLeft: 36 },
  persoGrand: { position: 'absolute', right: 40, bottom: -6, width: 170, height: 205 },
  pastille: { backgroundColor: '#e5e5e2', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16 },
  perso: { position: 'absolute', right: 4, bottom: -4, width: 122, height: 152 },
  recherche: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.doux, borderRadius: 999, paddingHorizontal: 16, height: 46 },
  champ: { flex: 1, fontSize: 16, fontFamily: f.normal, color: c.texte, height: 46 },
  h2: { fontSize: 19, paddingHorizontal: 16, marginTop: 4 },
  option: { flexDirection: 'row', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.ligne },
});
