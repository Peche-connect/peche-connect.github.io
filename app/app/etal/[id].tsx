import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IcVerrou } from '../../src/components/icones';
import { Bouton, Chip, Feuille, Pastille, Prix, Rond, Stepper, T, Vide, s } from '../../src/components/ui';
import { euro, heure, kg } from '../../src/format';
import { mentionsObligatoires } from '../../src/data/especes';
import { coupesPossibles, disponible, nomLot, offre, sousTotal } from '../../src/formats';
import type { Preparation, Produit } from '../../src/types';
import { AvisEnBref, ListeAvis } from '../../src/components/Avis';
import { coteDePeche, ileDe } from '../../src/data/demo';
import { ZONE_CAPTURE } from '../../src/data/especes';
import { partagerAutre, partagerWhatsApp } from '../../src/partage';
import { AfficheEtal } from '../../src/components/AfficheEtal';
import { Apparition, MonteDuBas, Rebond } from '../../src/components/Mouvement';
import { useGrille } from '../../src/ecran';
import { useApp } from '../../src/store';
import { couleurs as c } from '../../src/theme';

export default function EtalEcran() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const defil = useRef<ScrollView>(null);
  const yAvis = useRef(0);
  const e = app.etal(id);
  const { grand } = useGrille();
  const marges = useSafeAreaInsets();
  const [reglage, setReglage] = useState<{ produitId: string; kg: number; coupe?: string } | null>(null);
  if (!e) return <SafeAreaView style={{ flex: 1 }}><Vide titre="Étal introuvable" texte="Il n’est peut-être plus en ligne aujourd’hui." action="Retour à l’accueil" onAction={() => router.replace('/(client)')} /></SafeAreaView>;

  const suivi = app.e.favoris.includes(e.id); // pêcheur favori : alerte à chaque arrivage ou sortie
  const autre = app.e.panier && app.e.panier.etalId !== e.id;
  const nb = app.e.panier?.etalId === e.id ? app.e.panier.lignes.length : 0;
  const pro = !!app.e.session?.pro;
  const prodReglage = reglage ? e.produits.find((p) => p.id === reglage.produitId) : undefined;

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: c.fond }}>
      <ScrollView ref={defil} contentContainerStyle={{ paddingBottom: (nb ? 96 : 16) + marges.bottom }}>
        <View style={[s.photo, { height: e.photo ? 190 : 210 + marges.top, borderRadius: 0, overflow: 'hidden' }]}>
          {!e.photo ? (
            // sans photo du pêcheur : la photo du port sous le voile marine (même style que l'accueil), son nom et le pêcheur
            <View style={{ flex: 1, alignSelf: 'stretch', width: '100%', justifyContent: 'flex-end', padding: 18, paddingRight: 160 }}>
              <Image source={require('../../assets/ambiance/port-bandeau.jpg')} style={st.fond} resizeMode="cover" accessibilityLabel="Yoles de pêcheurs au port" />
              <Image source={require('../../assets/ambiance/voile-marine.png')} style={st.fond} resizeMode="stretch" />
              <Image source={require('../../assets/personnage/hd/tend.png')} style={{ position: 'absolute', right: -6, bottom: -4, width: 170, height: 158 }} resizeMode="contain" accessibilityLabel="Le pêcheur tend son poisson" />
              <T style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 }} gras>{e.port}</T>
              <T tresGras style={{ color: '#fff', fontSize: 28, lineHeight: 32 }}>Étal de {e.pecheur}</T>
            </View>
          ) : e.photo ? <Image source={{ uri: e.photo }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" accessibilityLabel={'Pêche du jour de ' + e.pecheur} /> : <AfficheEtal etal={e} hauteur={190} />}
          <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 14, right: 14, top: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Rond blanc label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(client)'))}><T tresGras style={{ fontSize: 20 }}>‹</T></Rond>
          </SafeAreaView>
        </View>
        <View style={{ padding: 16, gap: 8 }}>
          {e.photo ? <T tresGras style={{ fontSize: 26 }}>Étal de {e.pecheur}</T> : null}
          <T gris>{e.avis ? '' : 'Nouveau · '}{e.photo ? e.port + ' · ' : 'À '}{app.km(e)} km</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pastille texte={'Débarqué ' + heure(e.debarque) + ' · ' + app.depuis(e)} fonce={!app.frais(e)} />
            <Pastille texte={'Retrait jusqu’à ' + heure(e.limiteRetrait)} style={{ backgroundColor: c.doux }} />
            <Pastille texte={e.bateau} style={{ backgroundColor: c.doux }} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8, paddingHorizontal: 16, marginBottom: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={suivi ? 'Ne plus suivre ' + e.pecheur : 'Suivre ' + e.pecheur}
            onPress={() => (app.e.session ? app.suivreEtal(e.id, !suivi) : router.push({ pathname: '/connexion', params: { retour: '/etal/' + e.id } }))}>
            <T tresGras style={{ color: c.marine }}>{suivi ? '✓ Suivi' : 'Suivre ce pêcheur'}</T>
          </Pressable>
          <Pressable onPress={() => partagerWhatsApp(e)} accessibilityRole="button"><T tresGras style={{ color: c.marine }}>Envoyer sur WhatsApp</T></Pressable>
          <Pressable onPress={() => partagerAutre(e)} accessibilityRole="button"><T tresGras style={{ color: c.marine }}>Partager</T></Pressable>
        </View>
        <AvisEnBref etalId={e.id} note={e.note} nombre={e.avis} onVoir={() => defil.current?.scrollTo({ y: yAvis.current, animated: true })} />
        {pro ? (
          // Pour les restaurants et commerces : d'où vient le poisson, la facture, le froid
          <View style={{ marginHorizontal: 16, marginBottom: 12, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.ligne, gap: 6 }}>
            <T tresGras>Pour les professionnels</T>
            <T><T gras>Zone de pêche :</T> {ileDe(e.port) === 'Martinique' ? coteDePeche(e.port) + ' de la Martinique' : ileDe(e.port)} · {ZONE_CAPTURE}</T>
            <T><T gras>Facture</T> à chaque achat (PDF), au nom du pêcheur et de Pêche Connect</T>
            <T><T gras>Chaîne du froid :</T> le pêcheur s’engage à garder le poisson sous glace jusqu’au retrait</T>
          </View>
        ) : null}
        {app.sortie(e.id) ? (
          <Pressable onPress={() => router.push({ pathname: '/sortie/[id]', params: { id: e.id } })} accessibilityRole="button" style={{ marginHorizontal: 16, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: c.doux }}>
            <T><T tresGras>{e.pecheur} est en mer.</T> Réservez sa prochaine pêche avant son retour ›</T>
          </Pressable>
        ) : null}
        {autre ? (
          <View style={{ marginHorizontal: 16, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: c.accentPale, gap: 8 }}>
            <T>Votre panier contient déjà l’étal de <T tresGras>{app.etal(app.e.panier!.etalId)?.pecheur}</T>. Un panier = un seul pêcheur.</T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip titre="Vider le panier" actif onPress={app.viderPanier} />
              <Chip titre="Voir mon panier" onPress={() => router.push('/panier')} />
            </View>
          </View>
        ) : null}
        <T tresGras style={{ fontSize: 19, paddingHorizontal: 16, marginBottom: 10 }}>La pêche du jour</T>
        {/* Une rubrique par poisson (« Vivaneau »), puis une ligne par façon de le vendre :
            entier ou écaillé et vidé = au poisson (on choisit son poisson), filets / darnes / tranches = au poids précis */}
        <View style={[{ paddingHorizontal: 16, gap: 14 }, grand && { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }]}>
        {especesDe(e.produits).map(([espece, produits], i) => (
          <Apparition key={espece} delai={Math.min(i, 6) * 80} style={grand ? { width: '48.9%' } : undefined}>
            <View style={st.rubrique}>
              <T tresGras style={{ fontSize: 23, lineHeight: 27 }}>{espece}</T>
              <T gris style={{ fontSize: 12, marginTop: 2 }}>{mentionsObligatoires(espece, produits[0].engin)}</T>
              {produits.flatMap((p) => facons(p).map((f) => ({ p, f }))).map(({ p, f }, k) => (
                <LigneFacon key={p.id + '~' + (f?.nom ?? '')} premiere={k === 0} etalId={e.id} p={p} facon={f} bloque={!!autre} pro={pro}
                  onReglage={(q) => setReglage({ produitId: p.id, kg: q, coupe: f?.nom })} />
              ))}
            </View>
          </Apparition>
        ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, padding: 16, marginTop: 8, borderTopWidth: 1, borderTopColor: c.ligne }}>
          <IcVerrou couleur={c.gris} taille={18} />
          <T gris petit style={{ flex: 1 }}>L’adresse exacte et la messagerie avec {e.pecheur} s’ouvrent après la réservation.</T>
        </View>
        <View onLayout={(ev) => { yAvis.current = ev.nativeEvent.layout.y; }}><ListeAvis etalId={e.id} nombre={e.avis} /></View>
      </ScrollView>
      <MonteDuBas visible={nb > 0} style={{ ...st.barre, paddingBottom: 16 + marges.bottom }}>
        <Bouton titre="Voir mon panier" desactive={!nb} onPress={() => router.push('/panier')}
          gauche={<Rebond cle={nb}><View style={{ backgroundColor: c.accent, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 }}><T tresGras petit>{nb}</T></View></Rebond>}
          droite={<Rebond cle={nb ? sousTotal(app.e.panier!.lignes) : 0}><T tresGras style={{ color: '#fff' }}>env. {euro(nb ? sousTotal(app.e.panier!.lignes) : 0)}</T></Rebond>} />
      </MonteDuBas>

      <Feuille visible={!!reglage && !!prodReglage} onFermer={() => setReglage(null)} titre={(prodReglage?.espece ?? '') + (reglage?.coupe ? ' · ' + reglage.coupe.toLowerCase() : '')}>
        {reglage && prodReglage ? (
          <View style={{ gap: 14 }}>
            <T gris>{euro(prodReglage.prixKg + (prodReglage.preparations.find((y) => y.nom === reglage.coupe)?.supplementKg ?? 0))}/kg · {kg(prodReglage.dispoKg)} disponibles · vous payez le poids réel pesé</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
              <Pressable onPress={() => setReglage({ ...reglage, kg: Math.max(0, Math.round((reglage.kg - 0.1) * 10) / 10) })} style={{ width: 76, height: 56, borderRadius: 16, backgroundColor: c.doux, alignItems: 'center', justifyContent: 'center' }}><T tresGras>−100 g</T></Pressable>
              <View style={{ alignItems: 'center', minWidth: 120 }}>
                <T tresGras style={{ fontSize: 40 }}>{kg(reglage.kg)}</T>
                <T gras gris>≈ {euro(reglage.kg * prodReglage.prixKg)}</T>
              </View>
              <Pressable onPress={() => setReglage({ ...reglage, kg: Math.min(prodReglage.dispoKg, Math.round((reglage.kg + 0.1) * 10) / 10) })} style={{ width: 76, height: 56, borderRadius: 16, backgroundColor: c.doux, alignItems: 'center', justifyContent: 'center' }}><T tresGras>+100 g</T></Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {(pro ? [1, 2, 5, 10, 20] : [0.5, 1, 1.5, 2, 3, 5]).filter((x) => x <= prodReglage.dispoKg).map((x) => <Chip key={x} titre={x < 1 ? '500 g' : kg(x)} actif={Math.abs(reglage.kg - x) < 0.01} onPress={() => setReglage({ ...reglage, kg: x })} />)}
            </View>
            <Bouton titre={reglage.kg > 0 ? 'Valider ' + kg(reglage.kg) : 'Retirer du panier'} onPress={() => { app.reglerKg(e.id, reglage.produitId, reglage.kg, reglage.coupe); setReglage(null); }} />
          </View>
        ) : null}
      </Feuille>
    </SafeAreaView>
  );
}


// Les poissons de l'étal regroupés par espèce, dans l'ordre où le pêcheur les a mis
function especesDe(produits: Produit[]) {
  const m = new Map<string, Produit[]>();
  produits.forEach((p) => m.set(p.espece, [...(m.get(p.espece) ?? []), p]));
  return [...m.entries()];
}
// Les façons de vendre un produit : chaque coupe au kilo et à la pièce, une seule ligne pour les barquettes et les lots
const facons = (p: Produit): (Preparation | undefined)[] => {
  if (p.format === 'portion' || p.format === 'lot') return [undefined];
  const cs = coupesPossibles(p);
  return cs.length ? cs : [undefined];
};

function LigneFacon({ etalId, p, facon, bloque, pro, premiere, onReglage }: { etalId: string; p: Produit; facon?: Preparation; bloque: boolean; pro: boolean; premiere: boolean; onReglage: (kg: number) => void }) {
  const app = useApp();
  const dispo = disponible(p);
  const prixKg = p.prixKg + (facon?.supplementKg ?? 0);
  const lignes = app.e.panier?.etalId === etalId ? app.e.panier.lignes.filter((l) => l.produitId === p.id && (!facon || l.preparation === facon.nom)) : [];
  const nom = p.format === 'portion' && p.portion ? 'Barquettes de ' + p.portion.type.toLowerCase()
    : p.format === 'lot' && p.lot ? 'Le ' + nomLot(p.lot)
    : facon?.nom ?? 'Entier';
  const detail = p.format === 'piece' ? 'Au poisson · payé au poids réel'
    : p.format === 'kilo' ? 'Au poids, à 100 g près · ' + kg(p.dispoKg) + ' dispo'
    : offre(p).detail;
  const prix = p.format === 'lot' && p.lot ? euro(p.lot.prix) : euro(prixKg) + '/kg';
  const plus = (label: string, onPress: () => void) => (
    <Pressable accessibilityLabel={label} onPress={onPress} style={st.plus}>
      <T tresGras style={{ color: '#fff', fontSize: 18, lineHeight: 20 }}>+</T><T tresGras style={{ color: '#fff' }}>Ajouter</T>
    </Pressable>
  );
  let action: React.ReactNode = null;
  if (dispo && !bloque) {
    if (p.format === 'kilo') {
      const q = app.kgPanier(etalId, p.id, facon?.nom);
      const pasKg = pro ? Math.max(1, p.pasKg ?? 0.5) : p.pasKg ?? 0.5;
      const regler = (signe: 1 | -1) => app.reglerKg(etalId, p.id, q === 0 && signe > 0 ? 1 : q + pasKg * signe, facon?.nom);
      action = q ? <Rebond cle={q}><Stepper valeur={kg(q)} onMoins={() => regler(-1)} onPlus={() => regler(1)} onValeur={() => onReglage(q)} /></Rebond>
        : plus('Ajouter ' + p.espece + ' ' + nom.toLowerCase(), () => regler(1));
    } else if (p.format === 'portion' || p.format === 'lot') {
      const n = app.nombrePanier(etalId, p.id);
      action = n ? <Rebond cle={n}><Stepper valeur={String(n)} onMoins={() => app.reglerNombre(etalId, p.id, n - 1)} onPlus={() => app.reglerNombre(etalId, p.id, n + 1)} /></Rebond>
        : plus('Ajouter ' + p.espece + ' ' + nom.toLowerCase(), () => app.reglerNombre(etalId, p.id, 1));
    }
  }
  // à la pièce : les poissons encore libres (ceux pris avec une autre façon n'apparaissent pas ici)
  const pieces = p.format === 'piece' ? (p.pieces ?? []).filter((x) => {
    const l = app.e.panier?.etalId === etalId ? app.e.panier.lignes.find((y) => y.produitId === p.id && y.pieceId === x.id) : undefined;
    return !l || !facon || l.preparation === facon.nom;
  }) : [];
  return (
    <View style={[st.facon, !premiere && st.faconSep, { opacity: dispo ? 1 : 0.5 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T tresGras style={{ fontSize: 17 }}>{nom}</T>
          <T gris petit>{!dispo ? 'Épuisé' : detail}</T>
        </View>
        <Prix texte={prix} style={{ fontSize: 15 }} />
      </View>
      {action || lignes.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: lignes.length ? 'space-between' : 'flex-end', gap: 10 }}>
          {lignes.length ? <Rebond cle={sousTotal(lignes)} style={{ flexShrink: 1 }}><T tresGras style={{ color: c.marine }}>Dans le panier · ≈ {euro(sousTotal(lignes))}</T></Rebond> : null}
          {action}
        </View>
      ) : null}
      {p.format === 'piece' && dispo && !bloque && pieces.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {pieces.map((x) => {
            const pris = lignes.some((l) => l.pieceId === x.id);
            return <Chip key={x.id} titre={(pris ? '✓ ' : '') + '~' + kg(x.poidsKg) + ' · ≈ ' + euro(x.poidsKg * prixKg)} actif={pris}
              onPress={() => app.basculerPiece(etalId, p.id, x.id, facon?.nom)} />;
          })}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  rubrique: { borderWidth: 1, borderColor: c.ligne, borderRadius: 18, padding: 16, paddingBottom: 6 },
  facon: { paddingVertical: 12, gap: 10 },
  faconSep: { borderTopWidth: 1, borderTopColor: c.ligne },
  plus: { height: 40, borderRadius: 20, paddingHorizontal: 16, flexDirection: 'row', gap: 6, backgroundColor: c.marine, alignItems: 'center', justifyContent: 'center' },
  fond: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  carte: { borderWidth: 1, borderColor: c.ligne, borderRadius: 18, padding: 16, gap: 10, backgroundColor: '#fff' },
  carteChoisie: { borderColor: c.marine, borderWidth: 2, padding: 15 },
  barre: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: c.ligne },
});
