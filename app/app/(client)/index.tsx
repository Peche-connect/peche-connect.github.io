import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BanniereInstaller } from '../../src/components/BanniereInstaller';
import { CarteEtal } from '../../src/components/CarteEtal';
import { SortiesAnnoncees } from '../../src/components/Sorties';
import { Apparition, MotsQuiMontent } from '../../src/components/Mouvement';
import { ouvrirPageSite, PiedDePage } from '../../src/components/Vitrine';
import { IcCompte, IcLoupe } from '../../src/components/icones';
import { Chip, Feuille, Logo, Rond, T, Vide } from '../../src/components/ui';
import { ChoixPort } from '../../src/components/ChoixPort';
import { FILTRES, ileDe } from '../../src/data/demo';
import { portParPosition, premiereVisite } from '../../src/localisation';
import { disponible } from '../../src/formats';
import { useGrille } from '../../src/ecran';
import { useApp } from '../../src/store';
import { couleurs as c, polices as f } from '../../src/theme';
import { mesurer } from '../../src/mesure';
import { AvatarPecheur } from '../../src/components/AvatarPecheur';
import { NOM_ASSISTANT } from '../../src/data/aide';
import { reponseNonLue } from '../../src/aideFils';

export default function Accueil() {
  const app = useApp();
  const [filtre, setFiltre] = useState('Tout');
  const [q, setQ] = useState('');
  const [choixCommune, setChoixCommune] = useState(false);
  // Réponse de l'équipe pas encore lue dans Tonton Mano
  const [reponseEquipe, setReponseEquipe] = useState(false);
  useFocusEffect(useCallback(() => { reponseNonLue().then(setReponseEquipe); }, []));
  // première visite : on cherche l'île de la personne (Martinique, Guadeloupe, Saint-Martin, Saint-Barth)
  useEffect(() => { premiereVisite().then(async (oui) => { if (!oui) return; const p = await portParPosition(); if (p) app.choisirCommune(p); }); }, []);
  const ile = ileDe(app.e.commune);
  const { grand, largeurCarte, ecart } = useGrille();
  // téléphone : défilement de côté ; ordinateur : grille de cartes
  const rangee = (etals: typeof app.e.etals) => grand
    ? <View style={[st.grille, { gap: ecart }]}>{etals.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 6) * 90}><CarteEtal etal={e} largeur={largeurCarte} /></Apparition>)}</View>
    : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>{etals.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 6) * 90}><CarteEtal etal={e} /></Apparition>)}</ScrollView>;

  const liste = useMemo(() => app.e.etals.filter((e) => {
    if (ileDe(e.port) !== ileDe(app.e.commune)) return false; // seulement les pêcheurs de son île
    if (filtre === 'Moins d’1 h' && !app.frais(e)) return false;
    if (filtre !== 'Tout' && filtre !== 'Moins d’1 h' && !e.produits.some((p) => p.espece.startsWith(filtre) && disponible(p))) return false;
    const t = q.trim().toLowerCase();
    if (t && !(e.pecheur + ' ' + e.port + ' ' + e.produits.map((p) => p.espece).join(' ')).toLowerCase().includes(t)) return false;
    return e.produits.length > 0;
  }).sort((a, b) => app.km(a) - app.km(b)), [app, filtre, q]);
  const recents = liste.filter(app.frais);
  const accueilPlein = filtre === 'Tout' && !q;
  // sur l'accueil, la grande liste ne répète pas les étals déjà montrés dans « Arrivé il y a moins d'une heure »
  const montrerRecents = recents.length > 0 && filtre !== 'Moins d’1 h';
  const autres = accueilPlein && montrerRecents ? liste.filter((x) => !app.frais(x)) : liste;
  const initiations = app.initiationsOuvertes();
  const favoris = app.e.etals.filter((x) => app.e.favoris.includes(x.id));
  // « Mes poissons préférés » arrivés aujourd'hui (encore disponibles)
  const aimes = app.e.suivis;
  const mesPoissons = aimes.length ? liste.filter((x) => x.produits.some((p) => aimes.includes(p.espece) && disponible(p))) : [];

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
          <TextInput value={q} onChangeText={setQ} onBlur={() => { if (q.trim()) mesurer('recherche'); }} onSubmitEditing={() => { if (q.trim()) mesurer('recherche'); }} placeholder="Thon, vivaneau, un port…" placeholderTextColor={c.grisClair} style={st.champ} accessibilityLabel="Rechercher" />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }} style={{ flexGrow: 0, flexShrink: 0, minHeight: 62 }}>
        {FILTRES.map((x) => <Chip key={x} titre={x} actif={filtre === x} onPress={() => { if (x !== filtre && x !== 'Tout') mesurer('filtre_espece'); setFiltre(x); }} />)}
      </ScrollView>
      <ScrollView contentContainerStyle={{ paddingBottom: 0, gap: 20 }}>
        {filtre === 'Tout' && !q ? <BanniereInstaller /> : null}
        {filtre === 'Tout' && !q ? (
          <View style={[st.bandeau, grand && st.bandeauGrand]}>
            {/* grande photo du port, voilée de marine à gauche pour que le texte reste lisible */}
            <Image source={require('../../assets/ambiance/port-bandeau.jpg')} style={st.fondPhoto} resizeMode="cover" accessibilityLabel="Yoles de pêcheurs au port" />
            <Image source={require('../../assets/ambiance/voile-marine.png')} style={st.fondPhoto} resizeMode="stretch" />
            <View style={{ width: grand ? '60%' : '62%', gap: 10 }}>
              <MotsQuiMontent texte="Le poisson du jour, en direct des pêcheurs" style={{ color: '#fff', fontSize: grand ? 34 : 23, lineHeight: grand ? 39 : 27 }} />
              <Apparition delai={650} decalage={8}>
                <T gras style={{ color: '#fff', fontSize: grand ? 16 : 14 }}>{liste.length ? liste.length + (liste.length > 1 ? ' étals ouverts' : ' étal ouvert') + '' : app.e.etals.some((x) => ileDe(x.port) === ile) ? 'Aucun étal pour cette recherche' : 'Bientôt en ' + ile}</T>
              </Apparition>
              <Apparition delai={1000} decalage={6} style={{ alignSelf: 'flex-start' }}>
                <Pressable accessibilityRole="link" onPress={() => ouvrirPageSite('/lancement')} hitSlop={8} style={{ backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, marginTop: 4 }}>
                  <T tresGras style={{ color: c.marine, fontSize: 14 }}>Découvrir le projet ›</T>
                </Pressable>
              </Apparition>
            </View>
            <Image source={require('../../assets/personnage/hd/tend.png')} style={grand ? st.persoGrand : st.perso} resizeMode="contain" accessibilityLabel="Le pêcheur tend un vivaneau" />
          </View>
        ) : null}
        {!liste.length ? (
          !app.e.etals.some((e) => ileDe(e.port) === ile)
            ? <Vide titre={'Bientôt en ' + ile} texte="Les pêcheurs arrivent bientôt."  action="Changer de port" onAction={() => setChoixCommune(true)} />
            : <Vide titre="Aucun étal ne correspond" texte="Essayez un autre poisson ou effacez la recherche." action="Tout afficher" onAction={() => { setFiltre('Tout'); setQ(''); }} />
        ) : (
          <>
            {filtre === 'Tout' && !q && mesPoissons.length ? (
              <View style={{ gap: 10 }}>
                <T tresGras style={st.h2}>Vos poissons sont arrivés</T>
                {rangee(mesPoissons)}
              </View>
            ) : null}
            {filtre === 'Tout' && !q && favoris.length ? (
              <View style={{ gap: 10 }}>
                <T tresGras style={st.h2}>Mes pêcheurs</T>
                {rangee(favoris)}
              </View>
            ) : null}
            {montrerRecents ? (
              <View style={{ gap: 10 }}>
                <T tresGras style={st.h2}>Tout juste arrivés</T>
                {rangee(recents)}
              </View>
            ) : null}
            <View style={{ gap: 10 }}>
              <T tresGras style={st.h2}>{accueilPlein ? (autres.length === liste.length ? 'Tous les étals du jour' : 'Les autres étals') : liste.length + ' étal' + (liste.length > 1 ? 's' : '') + ' trouvé' + (liste.length > 1 ? 's' : '')}</T>
              {grand ? <View style={[st.grille, { gap: ecart, rowGap: 22 }]}>{autres.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 6) * 90}><CarteEtal etal={e} largeur={largeurCarte} /></Apparition>)}</View>
                : <View style={{ paddingHorizontal: 16, gap: 18 }}>{autres.map((e, i) => <Apparition key={e.id} delai={Math.min(i, 4) * 90}><CarteEtal etal={e} large /></Apparition>)}</View>}
            </View>
            {filtre === 'Tout' && !q ? <SortiesAnnoncees titre={st.h2} /> : null}
            {filtre === 'Tout' && !q && !app.e.suivis.length ? (
              // « Mes poissons préférés » : une seule carte, tant que le client n'en a choisi aucun
              <Pressable accessibilityRole="link" onPress={() => router.navigate('/(client)/besoins')}
                style={{ marginHorizontal: 16, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.ligne, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T tresGras style={{ fontSize: 16 }}>Quels poissons aimez-vous ?</T>
                </View>
                <T tresGras style={{ color: c.marine, fontSize: 20 }}>›</T>
              </Pressable>
            ) : null}
            {filtre === 'Tout' && !q && initiations.length ? (
              <Pressable accessibilityRole="link" onPress={() => router.push('/initiations')}
                style={{ marginHorizontal: 16, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.ligne, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T tresGras style={{ fontSize: 16 }}>Initiation à la pêche</T>
                </View>
                <T tresGras style={{ color: c.marine, fontSize: 20 }}>›</T>
              </Pressable>
            ) : null}
          </>
        )}
        <PiedDePage />
      </ScrollView>
      {/* Petit assistant d'aide : le pêcheur en rond, en bas à droite */}
      <Pressable onPress={() => { mesurer('aide'); router.push('/aide'); }} accessibilityRole="button" accessibilityLabel={'Une question ? ' + NOM_ASSISTANT + ' vous répond'}
        style={{ position: 'absolute', right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 999, paddingLeft: 14, padding: 4, borderWidth: 1, borderColor: c.ligne, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
        <T tresGras>{reponseEquipe ? 'Réponse de l’équipe' : 'Une question ?'}</T>
        <View>
          <AvatarPecheur taille={46} />
          {reponseEquipe ? <View style={{ position: 'absolute', top: 0, right: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: c.alerte, borderWidth: 2, borderColor: '#fff' }} /> : null}
        </View>
      </Pressable>
      <Feuille visible={choixCommune} onFermer={() => setChoixCommune(false)} titre="Retrait près de…">
        <ChoixPort actuel={app.e.commune} onChoisir={(p) => { app.choisirCommune(p); setChoixCommune(false); }} />
      </Feuille>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  bandeau: { marginHorizontal: 16, minHeight: 250, borderRadius: 20, paddingLeft: 20, paddingVertical: 22, justifyContent: 'center', overflow: 'hidden', backgroundColor: c.marine },
  bandeauGrand: { minHeight: 330, paddingLeft: 44 },
  persoGrand: { position: 'absolute', right: 40, bottom: -4, width: 300, height: 279 },
  fondPhoto: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  pastille: { backgroundColor: '#e5e5e2', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16 },
  perso: { position: 'absolute', right: -8, bottom: -4, width: 165, height: 153 },
  recherche: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.doux, borderRadius: 999, paddingHorizontal: 16, height: 46 },
  champ: { flex: 1, fontSize: 16, fontFamily: f.normal, color: c.texte, height: 46 },
  h2: { fontSize: 19, paddingHorizontal: 16, marginTop: 4 },
  option: { flexDirection: 'row', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.ligne },
});
