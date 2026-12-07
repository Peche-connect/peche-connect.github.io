import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IcVerrou } from '../../src/components/icones';
import { Bouton, Chip, Feuille, Pastille, Prix, Rond, Stepper, T, Vide, s } from '../../src/components/ui';
import { euro, heure, kg } from '../../src/format';
import { mentionsObligatoires } from '../../src/data/especes';
import { coupesPossibles, disponible, offre, sousTotal } from '../../src/formats';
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
  const [reglage, setReglage] = useState<{ produitId: string; kg: number } | null>(null);
  const [coupes, setCoupes] = useState<Record<string, string>>({}); // coupe choisie avant l'ajout au panier
  if (!e) return <SafeAreaView style={{ flex: 1 }}><Vide titre="Étal introuvable" texte="Il n’est peut-être plus en ligne aujourd’hui." action="Retour à l’accueil" onAction={() => router.replace('/(client)')} /></SafeAreaView>;

  const suivi = app.e.favoris.includes(e.id); // pêcheur favori : alerte à chaque arrivage ou sortie
  const autre = app.e.panier && app.e.panier.etalId !== e.id;
  const nb = app.e.panier?.etalId === e.id ? app.e.panier.lignes.length : 0;
  const pro = !!app.e.session?.pro;
  const pas = (produitId: string, signe: 1 | -1, pasKg = 0.5) => {
    const q = app.kgPanier(e.id, produitId);
    app.reglerKg(e.id, produitId, q === 0 && signe > 0 ? 1 : q + (pro ? Math.max(1, pasKg) : pasKg) * signe, coupes[produitId]);
  };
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
        <View style={[{ paddingHorizontal: 16, gap: 12 }, grand && { flexDirection: 'row', flexWrap: 'wrap' }]}>
        {e.produits.map((p, i) => {
          const dispo = disponible(p), o = offre(p);
          const plus = (label: string, onPress: () => void) => (
            <Pressable accessibilityLabel={label} onPress={onPress} style={{ height: 42, borderRadius: 21, paddingHorizontal: 16, flexDirection: 'row', gap: 6, backgroundColor: c.marine, alignItems: 'center', justifyContent: 'center' }}>
              <T tresGras style={{ color: '#fff', fontSize: 20, lineHeight: 22 }}>+</T><T tresGras style={{ color: '#fff' }}>Ajouter</T>
            </Pressable>
          );
          let action: React.ReactNode = null;
          if (dispo && !autre) {
            if (p.format === 'kilo') {
              const q = app.kgPanier(e.id, p.id);
              action = q ? <Rebond cle={q}><Stepper valeur={kg(q)} onMoins={() => pas(p.id, -1, p.pasKg)} onPlus={() => pas(p.id, 1, p.pasKg)} onValeur={() => setReglage({ produitId: p.id, kg: q })} /></Rebond>
                : plus('Ajouter ' + p.espece, () => pas(p.id, 1, p.pasKg));
            } else if (p.format === 'portion' || p.format === 'lot') {
              const n = app.nombrePanier(e.id, p.id);
              action = n ? <Rebond cle={n}><Stepper valeur={String(n)} onMoins={() => app.reglerNombre(e.id, p.id, n - 1)} onPlus={() => app.reglerNombre(e.id, p.id, n + 1)} /></Rebond>
                : plus('Ajouter ' + p.espece + (p.format === 'portion' ? ' en barquette' : ' en lot'), () => app.reglerNombre(e.id, p.id, 1));
            }
          }
          const lignesP = app.e.panier?.etalId === e.id ? app.e.panier.lignes.filter((l) => l.produitId === p.id) : [];
          const dansPanier = lignesP.length > 0;
          // coupe : celle du panier, sinon celle choisie, sinon la première proposée par le pêcheur
          const coupesP = coupesPossibles(p);
          // un seul choix de découpe (ex. « En filets ») : il va dans le titre, « Vivaneau en filets »
          const decoupeSeule = p.format === 'kilo' && coupesP.length === 1 && /^En /.test(coupesP[0].nom);
          const coupe = lignesP[0]?.preparation ?? coupes[p.id] ?? coupesP[0]?.nom ?? p.preparations[0]?.nom;
          const choixCoupe = (p.format === 'kilo' || p.format === 'piece') && coupesP.length > 1 && dispo && !autre;
          return (
            <Apparition key={p.id} delai={Math.min(i, 6) * 80} style={grand ? { width: '48.9%' } : undefined}>
              <View style={[st.carte, dansPanier && st.carteChoisie, { opacity: dispo ? 1 : 0.5 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T tresGras style={{ fontSize: 21, lineHeight: 25 }}>{p.espece}{p.format === 'portion' && p.portion ? ' · ' + p.portion.type.toLowerCase() : p.format === 'piece' && p.espece !== 'Langouste' ? ' entier' : decoupeSeule ? ' ' + coupesP[0].nom.toLowerCase() : ''}</T>
                    {(choixCoupe && p.format === 'kilo') || decoupeSeule ? null : <T gris petit>{o.detail}</T>}
                  </View>
                  <Rebond cle={coupe ?? ''}><Prix texte={choixCoupe || decoupeSeule ? euro(p.prixKg + (p.preparations.find((y) => y.nom === coupe)?.supplementKg ?? 0)) + '/kg' : o.prix} style={{ fontSize: 16 }} /></Rebond>
                </View>
                <T gris style={{ fontSize: 12 }}>{mentionsObligatoires(p.espece, p.engin)}</T>
                {choixCoupe ? (
                  <View style={{ gap: 6 }}>
                    <T gras petit>Choisissez la coupe</T>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {coupesP.map((pp) => (
                        <Chip key={pp.nom} actif={coupe === pp.nom} titre={pp.nom + ' · ' + euro(p.prixKg + pp.supplementKg) + '/kg'}
                          onPress={() => { setCoupes({ ...coupes, [p.id]: pp.nom }); if (dansPanier) app.choisirCoupe(e.id, p.id, pp.nom); }} />
                      ))}
                    </View>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44 }}>
                  {dansPanier ? (
                    <Rebond cle={sousTotal(lignesP)} style={{ flexShrink: 1 }}>
                      <T tresGras style={{ color: c.marine }}>Dans le panier · ≈ {euro(sousTotal(lignesP))}</T>
                    </Rebond>
                  ) : <T tresGras petit style={{ color: !dispo ? c.alerte : c.vert }}>{!dispo ? 'Épuisé' : o.reste + ' dispo'}</T>}
                  {action}
                </View>
                {p.format === 'piece' && dispo && !autre ? (
                  <View style={{ gap: 6 }}>
                    <T gris petit>Choisissez votre poisson (poids approximatif, payé au poids réel) :</T>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {(p.pieces ?? []).map((x) => {
                        const pris = app.pieceDansPanier(e.id, p.id, x.id);
                        return <Chip key={x.id} titre={(pris ? '✓ ' : '') + '~' + kg(x.poidsKg) + ' · ≈ ' + euro(x.poidsKg * p.prixKg)} actif={pris} onPress={() => app.basculerPiece(e.id, p.id, x.id, coupe)} />;
                      })}
                    </View>
                  </View>
                ) : null}
              </View>
            </Apparition>
          );
        })}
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

      <Feuille visible={!!reglage && !!prodReglage} onFermer={() => setReglage(null)} titre={prodReglage?.espece ?? ''}>
        {reglage && prodReglage ? (
          <View style={{ gap: 14 }}>
            <T gris>{euro(prodReglage.prixKg)}/kg · {kg(prodReglage.dispoKg)} disponibles · vous payez le poids réel pesé</T>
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
            <Bouton titre={reglage.kg > 0 ? 'Valider ' + kg(reglage.kg) : 'Retirer du panier'} onPress={() => { app.reglerKg(e.id, reglage.produitId, reglage.kg); setReglage(null); }} />
          </View>
        ) : null}
      </Feuille>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  fond: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  carte: { borderWidth: 1, borderColor: c.ligne, borderRadius: 18, padding: 16, gap: 10, backgroundColor: '#fff' },
  carteChoisie: { borderColor: c.marine, borderWidth: 2, padding: 15 },
  barre: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: c.ligne },
});
