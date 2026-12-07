import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bouton, Chip, EnTete, Feuille, Ligne, T, Vide } from '../src/components/ui';
import { euro, kg, FRAIS_LIVRAISON, FRAIS_SERVICE, LIVRAISON_MIN_KG } from '../src/format';
import type { LignePanier } from '../src/types';
import { cleLigne, libelleLigne, nomLigne, montantBloque, pesable, sousTotal, valeur } from '../src/formats';
import { MODE_DEMO, useApp } from '../src/store';
import { couleurs as c, polices as f } from '../src/theme';

export default function PanierEcran() {
  const app = useApp();
  const [paiement, setPaiement] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const p = app.e.panier;
  if (!p) return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre="Mon panier" fermer />
      <Vide titre="Votre panier est vide" texte="Ouvrez un étal et ajoutez des kilos avec +." action="Voir les étals" onAction={() => router.replace('/(client)')} />
    </SafeAreaView>
  );
  const e = app.etal(p.etalId)!;
  const cren = app.creneaux(e);
  const creneau = app.e.creneau && cren.includes(app.e.creneau) ? app.e.creneau : cren[Math.min(1, cren.length - 1)];
  const pro = app.e.session?.pro;
  const totalKg = p.lignes.reduce((t, l) => t + l.kg, 0);
  // Livraison : par le pêcheur s'il la propose (son surcoût, sans commission), sinon par chauffeur pour les gros achats des pros
  const lp = e.livraison;
  const livraisonPossible = !!lp || (!!pro && totalKg >= LIVRAISON_MIN_KG);
  const livrer = livraisonPossible && app.e.livraison;
  const fraisLivr = lp ? lp.frais : FRAIS_LIVRAISON;
  const adressePro = pro ? pro.adresse || pro.raison + ', ' + pro.commune : '';
  const adresse = app.e.adresseLivraison || adressePro;
  const manqueAdresse = !!livrer && !!lp && adresse.trim().length < 5;
  const st = sousTotal(p.lignes), bloque = montantBloque(p.lignes, livrer ? fraisLivr : 0);
  const aPeser = p.lignes.some(pesable);

  const reserver = () => {
    setEnvoi(true);
    // Mode réel : la fonction serveur « creer-reservation » vérifie le panier puis ouvre la page de paiement
    // Stripe (empreinte bancaire) ; au retour, le bon s'affiche.
    setTimeout(async () => {
      const code = await app.reserver();
      setEnvoi(false);
      if (code) router.replace({ pathname: '/bon/[code]', params: { code } });
    }, MODE_DEMO ? 600 : 0);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre="Mon panier" sousTitre={'Étal de ' + e.pecheur + ' · ' + e.port} fermer />
      <ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, margin: 16, marginBottom: 4, padding: 12, borderRadius: 14, backgroundColor: c.doux }}>
          <Image source={require('../assets/personnage/hd/barquette.png')} style={{ width: 62, height: 78 }} resizeMode="contain" accessibilityIgnoresInvertColors />
          <T gris style={{ flex: 1 }}>Le pêcheur prépare votre poisson comme vous l’avez choisi.</T>
        </View>
        {p.lignes.map((l) => {
          const pr = e.produits.find((x) => x.id === l.produitId)!;
          const cle = cleLigne(l);
          return (
            <View key={cle} style={{ padding: 16, gap: 8, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <T tresGras style={{ flex: 1 }}>{titreLigne(l)}</T>
                <T tresGras>{(pesable(l) ? '≈ ' : '') + euro(valeur(l))}</T>
              </View>
              {l.format === 'piece' && pr.teteAuChoix ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Chip titre="Avec la tête" actif={l.tete !== 'sans'} onPress={() => app.choisirTete(cle, 'avec')} />
                  <Chip titre="Sans la tête" actif={l.tete === 'sans'} onPress={() => app.choisirTete(cle, 'sans')} />
                </View>
              ) : null}
              {l.format === 'lot' ? null : <T gris petit>{euro(l.prixKg + l.supplementKg) + '/kg'}</T>}
            </View>
          );
        })}
        <View style={{ padding: 16, gap: 12 }}>
          <Pressable onPress={() => router.back()}><T tresGras>+ Ajouter d’autres poissons</T></Pressable>
          {lp || pro ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[['Je viens chercher', 'Au port · ' + e.port, false], ['Livraison', lp ? (lp.frais ? '+' + euro(lp.frais) : 'Offerte') + (lp.heure ? ' · ' + lp.heure.toLowerCase() : '') : livraisonPossible ? 'Par chauffeur · ' + euro(FRAIS_LIVRAISON) : 'Dès ' + LIVRAISON_MIN_KG + ' kg', true]].map(([t, d, v]) => (
                <Pressable key={String(t)} disabled={v === true && !livraisonPossible} onPress={() => app.choisirLivraison(v as boolean)}
                  style={{ flex: 1, borderRadius: 12, padding: 12, borderWidth: livrer === v ? 2 : 1, borderColor: livrer === v ? c.marine : c.ligne, backgroundColor: livrer === v ? c.doux : '#fff', opacity: v === true && !livraisonPossible ? 0.45 : 1 }}>
                  <T tresGras>{String(t)}</T><T gris petit>{String(d)}</T>
                </Pressable>
              ))}
            </View>
          ) : null}
          {livrer && lp ? (
            <View style={{ gap: 6 }}>
              <T gras>Adresse de livraison · {lp.zone}</T>
              <TextInput value={adresse} onChangeText={app.choisirAdresseLivraison} placeholder="Ex. 12 rue Schoelcher, Le Lamentin" accessibilityLabel="Adresse de livraison"
                style={{ height: 52, borderRadius: 12, backgroundColor: c.doux, paddingHorizontal: 16, fontSize: 16, fontFamily: f.gras, color: c.texte }} />
            </View>
          ) : livrer ? <T gris petit>Livré à : {adressePro}</T> : null}
          {livrer && lp?.heure ? null : <T tresGras style={{ fontSize: 16 }}>{livrer ? 'Créneau de livraison' : 'Retrait · ' + e.port}</T>}
          {livrer && lp?.heure ? null : <View style={{ flexDirection: 'row', gap: 8 }}>
            {cren.map((x) => (
              <Pressable key={x} onPress={() => app.choisirCreneau(x)} style={{ flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: creneau === x ? 2 : 1, borderColor: creneau === x ? c.marine : c.ligne, backgroundColor: creneau === x ? c.doux : '#fff' }}>
                <T gras={creneau !== x} tresGras={creneau === x} petit>{x}</T>
              </Pressable>
            ))}
          </View>}
          <Pressable onPress={() => setPaiement(true)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: c.ligne, borderRadius: 14, padding: 14 }}>
            <View><T tresGras>Paiement</T><T gris petit>{MODE_DEMO ? 'Démo : aucun débit' : 'Carte bancaire ou Apple Pay'}</T></View>
            <T tresGras>Modifier</T>
          </Pressable>
          <View style={{ gap: 6 }}>
            <Ligne2 a={aPeser ? 'Sous-total estimé' : 'Sous-total'} b={euro(st)} />
            <Ligne2 a="Frais de service" b={euro(FRAIS_SERVICE)} />
            {livrer ? <Ligne2 a={lp ? 'Livraison par le pêcheur' : 'Livraison par chauffeur'} b={lp && !lp.frais ? 'Offerte' : euro(fraisLivr)} /> : null}
            <Ligne style={{ marginVertical: 4 }} />
            <Ligne2 a="Montant bloqué sur la carte" b={euro(bloque)} fort />
            <T gris petit>{aPeser ? 'Vous payez seulement le poids réel, pesé au retrait.' : 'Encaissé au retrait.'}</T>
          </View>
        </View>
      </ScrollView>
      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: c.ligne }}>
        {app.e.session ? (
          <Bouton titre={envoi ? 'Paiement en cours…' : manqueAdresse ? 'Indiquez l’adresse de livraison' : 'Réserver et payer'} desactive={envoi || manqueAdresse} onPress={() => { app.choisirCreneau(creneau); reserver(); }} />
        ) : (
          <Bouton titre={app.e.profilIncomplet ? "Terminer l’inscription pour réserver" : "Se connecter pour réserver"} onPress={() => { app.choisirCreneau(creneau); router.push({ pathname: '/connexion', params: { retour: '/panier' } }); }} />
        )}
      </View>
      <Feuille visible={paiement} onFermer={() => setPaiement(false)} titre="Moyen de paiement">
        <T gris style={{ marginBottom: 10 }}>{MODE_DEMO ? 'En mode démo, aucun paiement réel n’est fait.' : 'Le paiement est sécurisé par Stripe.'}</T>
        <Bouton titre="Fermer" onPress={() => setPaiement(false)} />
      </Feuille>
    </SafeAreaView>
  );
}

function Ligne2({ a, b, fort }: { a: string; b: string; fort?: boolean }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T tresGras={fort}>{a}</T><T tresGras={fort}>{b}</T></View>;
}

// « Vivaneau en filets · 1 kg », « Vivaneau écaillé et vidé · 1 poisson ~1,5 kg » : la façon choisie sur l'étal
function titreLigne(l: LignePanier) {
  if (l.format !== 'kilo' && l.format !== 'piece') return libelleLigne(l);
  return nomLigne(l) + ' · ' + (l.format === 'piece' ? '1 poisson ~' + kg(l.kg) : kg(l.kg));
}

