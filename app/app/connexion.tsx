import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoutonApple } from '../src/components/BoutonApple';
import { LiensLegaux } from '../src/components/LiensLegaux';
import { Bouton, Logo, T } from '../src/components/ui';
import * as B from '../src/services/backend';
import { CODE_SMS_DEMO, MODE_DEMO, useApp } from '../src/store';
import { couleurs as c, polices as f } from '../src/theme';
import type { Role } from '../src/types';

type Choix = Role | 'pro';
const EN_ATTENTE = 'peche-connect-inscription'; // rôle et prénom choisis avant de partir chez Google / vers l'e-mail
const urlActuelle = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.href : '');

// Connexion. Démo : numéro + code 123456. Mode réel (Firebase) : Google, Apple ou lien reçu par e-mail,
// gratuits et sans SMS ; à la première connexion, choix du rôle et du prénom.
export default function Connexion() {
  const app = useApp();
  // retour : écran où revenir après la connexion (ex. le panier quand on veut réserver)
  const { retour } = useLocalSearchParams<{ retour?: string }>();
  const [retourMemo, setRetourMemo] = useState<string | undefined>();
  const [role, setRole] = useState<Choix>('client');
  const [prenom, setPrenom] = useState('');
  const [tel, setTel] = useState('');
  const [email, setEmail] = useState('');
  const [etape, setEtape] = useState<'accueil' | 'code' | 'lien-envoye' | 'confirmer-email'>('accueil');
  const [code, setCode] = useState('');
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  const chiffres = tel.replace(/\D/g, '');
  const [compte, setCompte] = useState<{ email: string; fournisseur: 'google' | 'apple' | 'email' } | null>(null);
  useEffect(() => { if (!MODE_DEMO && app.e.profilIncomplet) B.compteConnecte().then(setCompte).catch(() => {}); }, [app.e.profilIncomplet]);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const prenomManquant = role === 'client' && !prenom.trim();

  // retour de Google ou du lien e-mail : on retrouve le rôle et le prénom choisis avant de partir
  useEffect(() => {
    AsyncStorage.getItem(EN_ATTENTE).then((v) => { if (v) { try { const x = JSON.parse(v); setRole(x.role); setPrenom(x.prenom ?? ''); if (x.retour) setRetourMemo(x.retour); } catch { /* ignoré */ } } });
    if (!MODE_DEMO && B.estLienEmail(urlActuelle())) terminerLien();
  }, []);

  if (!MODE_DEMO && app.e.session) return <Redirect href="/" />;

  const memoriser = () => AsyncStorage.setItem(EN_ATTENTE, JSON.stringify({ role, prenom, retour }));
  // Après connexion : enregistre le profil puis ouvre le bon espace
  const continuer = async (r: Choix = role, p: string = prenom) => {
    setOccupe(true); setErreur('');
    await AsyncStorage.removeItem(EN_ATTENTE);
    if (r === 'pecheur') { router.replace({ pathname: '/inscription-pecheur', params: { tel: chiffres } }); return; }
    if (r === 'pro') { router.replace({ pathname: '/inscription-pro', params: { tel: chiffres } }); return; }
    await app.connecter(chiffres, 'client', p.trim() || 'Client');
    setOccupe(false);
    // on revient là où on était (panier, mes bons…) ; sinon on va aux étals
    const brut = retour ?? retourMemo;
    const r2 = brut && /^\/[A-Za-z0-9/_\-()?=&.]*$/.test(brut) && !brut.startsWith('//') ? brut : undefined; // seulement un écran de l'appli
    if (r2 && router.canGoBack()) router.back(); else router.replace((r2 as any) || '/(client)');
  };
  // Connecté : profil existant → accueil ; première fois → enregistrer le rôle choisi
  const apresConnexion = async () => {
    const r = await app.recharger();
    if (r && !r.session && r.profilIncomplet) {
      const v = await AsyncStorage.getItem(EN_ATTENTE);
      const x = v ? JSON.parse(v) as { role: Choix; prenom: string } : null;
      if (x && (x.role !== 'client' || x.prenom)) await continuer(x.role, x.prenom);
    }
  };
  const terminerLien = async (adresse?: string) => {
    setOccupe(true); setErreur('');
    try {
      const ok = await B.terminerLienEmail(urlActuelle(), adresse);
      if (!ok) { setEtape('confirmer-email'); setOccupe(false); return; } // lien ouvert sur un autre appareil
      if (Platform.OS === 'web') window.history.replaceState(null, '', '/connexion');
      await apresConnexion();
    } catch (err) { setErreur((err as Error).message); setEtape('accueil'); }
    setOccupe(false);
  };

  // ── démo : numéro + code ──
  const envoyerCode = () => { setErreur(''); setEtape('code'); };
  const validerCode = async () => {
    if (code !== CODE_SMS_DEMO) { setErreur('Code incorrect (démo : ' + CODE_SMS_DEMO + ').'); return; }
    await continuer();
  };
  // ── mode réel ──
  const google = async () => {
    setErreur(''); setOccupe(true); await memoriser();
    try { await B.connexionGoogle(); await apresConnexion(); } catch (err) { setErreur((err as Error).message); }
    setOccupe(false);
  };
  const apple = async () => {
    setErreur(''); setOccupe(true); await memoriser();
    try { await B.connexionApple(); await apresConnexion(); } catch (err) { setErreur((err as Error).message); }
    setOccupe(false);
  };
  const lienEmail = async () => {
    setErreur(''); setOccupe(true); await memoriser();
    try { await B.envoyerLienEmail(email); setEtape('lien-envoye'); } catch (err) { setErreur((err as Error).message); }
    setOccupe(false);
  };

  const entete = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 }}>
      <Logo taille={44} />
      <T tresGras style={{ fontSize: 17, lineHeight: 23 }}>Réservez.{'\n'}Payez.{'\n'}Récupérez.</T>
    </View>
  );
  const choixRole = (
    <>
      <View style={st.bascule} accessibilityRole="radiogroup">
        {([['client', 'Particulier'], ['pro', 'Professionnel'], ['pecheur', 'Pêcheur']] as const).map(([r, libelle]) => (
          <Pressable key={r} accessibilityRole="radio" accessibilityState={{ checked: role === r }} onPress={() => setRole(r)} style={[st.choix, role === r && { backgroundColor: c.marine }]}>
            <T tresGras style={{ color: role === r ? c.surMarine : c.texte, fontSize: 14 }}>{libelle}</T>
          </Pressable>
        ))}
      </View>
      {role === 'pro' ? <T gris petit style={{ marginTop: -12 }}>Restaurant, poissonnerie, revendeur, traiteur : achats en volume et factures pour votre comptabilité.</T> : null}
      {role === 'client' ? (
        <View style={{ gap: 6 }}>
          <T gras>Votre prénom</T>
          <TextInput value={prenom} onChangeText={setPrenom} placeholder="Ex. Sophie" style={st.champ} autoComplete="given-name" />
        </View>
      ) : null}
    </>
  );
  const message = erreur ? <T style={{ color: c.alerte }} gras accessibilityRole="alert">{erreur}</T> : null;

  // Connecté mais profil pas encore rempli (première connexion sans choix mémorisé)
  if (!MODE_DEMO && app.e.profilIncomplet) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 22 }} keyboardShouldPersistTaps="handled">
          {entete}
          <View style={{ gap: 6 }}>
            <T tresGras style={{ fontSize: 24 }}>Encore une étape</T>
            <T gris>Dites-nous qui vous êtes pour ouvrir le bon espace.</T>
          </View>
          {compte ? (
            <View style={st.connecte} accessibilityLabel={'Connecté avec ' + compte.email}>
              <T tresGras style={{ fontSize: 18, color: compte.fournisseur === 'google' ? '#4285F4' : c.texte }}>{compte.fournisseur === 'google' ? 'G' : compte.fournisseur === 'apple' ? '' : '@'}</T>
              <View style={{ flex: 1 }}>
                <T gris petit>{compte.fournisseur === 'google' ? 'Connecté avec Google' : compte.fournisseur === 'apple' ? 'Connecté avec Apple' : 'Connecté par e-mail'}</T>
                <T gras numberOfLines={1}>{compte.email}</T>
              </View>
              <T gras style={{ color: '#12805c' }}>✓</T>
            </View>
          ) : null}
          {choixRole}
          {message}
          <Bouton titre={occupe ? 'Un instant…' : 'Continuer'} desactive={occupe || prenomManquant} onPress={() => continuer()} />
          <Pressable onPress={() => app.deconnecter()}><T gras style={{ textAlign: 'center', textDecorationLine: 'underline' }}>Changer de compte</T></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 22 }} keyboardShouldPersistTaps="handled">
        {entete}

        {etape === 'accueil' ? (
          <>
            <Image source={require('../assets/ambiance/yoles.jpg')} style={{ width: '100%', height: 170, borderRadius: 16 }} resizeMode="cover" accessibilityLabel="Yoles de pêcheurs sur la plage" />
            <View style={{ gap: 6 }}>
              <T tresGras style={{ fontSize: 24 }}>{retour ? 'Créez votre compte pour réserver' : 'Bienvenue'}</T>
              <T gris>{retour ? 'Quelques secondes suffisent. Votre panier vous attend.' : 'Le poisson du jour des pêcheurs de Martinique, réservé en quelques secondes.'}</T>
            </View>
            {choixRole}
            {MODE_DEMO ? (
              <>
                <View style={{ gap: 6 }}>
                  <T gras>Votre numéro de téléphone</T>
                  <TextInput value={tel} onChangeText={setTel} placeholder="0696 12 34 56" keyboardType="phone-pad" style={st.champ} autoComplete="tel" />
                  <T gris petit>Démo : aucun SMS n’est envoyé, le code est {CODE_SMS_DEMO}.</T>
                </View>
                <Bouton titre="Recevoir le code" onPress={envoyerCode} desactive={chiffres.length < 10} />
              </>
            ) : (
              <>
                {B.CONNEXION_GOOGLE ? (
                  <Pressable accessibilityRole="button" onPress={google} disabled={occupe || prenomManquant} style={[st.fournisseur, (occupe || prenomManquant) && { opacity: 0.4 }]}>
                    <T tresGras style={{ fontSize: 18, color: '#4285F4' }}>G</T><T tresGras style={{ fontSize: 16 }}>Continuer avec Google</T>
                  </Pressable>
                ) : null}
                {B.CONNEXION_APPLE ? <BoutonApple onPress={apple} desactive={occupe || prenomManquant} /> : null}
                {B.CONNEXION_EMAIL ? (
                  <View style={{ gap: 8 }}>
                    {B.CONNEXION_GOOGLE || B.CONNEXION_APPLE ? <T gris petit style={{ textAlign: 'center' }}>ou avec votre e-mail</T> : null}
                    <TextInput value={email} onChangeText={setEmail} placeholder="vous@exemple.fr" keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={st.champ} accessibilityLabel="Adresse e-mail" />
                    <Bouton titre={occupe ? 'Envoi…' : 'Recevoir un lien de connexion'} onPress={lienEmail} desactive={!emailOk || occupe || prenomManquant} />
                    <T gris petit>Pas de mot de passe : on vous envoie un lien, vous le touchez, vous êtes connecté.</T>
                  </View>
                ) : null}
              </>
            )}
            {message}
            {role === 'client' ? (
              <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(client)'))} style={{ alignSelf: 'center', padding: 8 }}>
                <T tresGras style={{ color: c.marine }}>{retour ? 'Revenir sans me connecter' : 'Voir les étals sans compte'}</T>
              </Pressable>
            ) : null}
            <T gris petit style={{ textAlign: 'center' }}>En continuant, vous acceptez les conditions générales et la politique de confidentialité.</T>
            <LiensLegaux centre />
          </>
        ) : etape === 'code' ? (
          <>
            <View style={{ gap: 6 }}>
              <T tresGras style={{ fontSize: 24 }}>Code reçu par SMS</T>
              <T gris>Démo : tapez {CODE_SMS_DEMO}.</T>
            </View>
            <TextInput value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} placeholder="••••••" keyboardType="number-pad" style={[st.champ, st.code]} autoComplete="sms-otp" textContentType="oneTimeCode" maxLength={6} />
            {message}
            <Bouton titre="Valider" onPress={validerCode} desactive={code.length !== 6} />
            <Pressable onPress={() => { setEtape('accueil'); setCode(''); setErreur(''); }}><T gras style={{ textAlign: 'center', textDecorationLine: 'underline' }}>Changer de numéro</T></Pressable>
          </>
        ) : etape === 'lien-envoye' ? (
          <>
            <View style={{ gap: 8 }}>
              <T tresGras style={{ fontSize: 24 }}>Regardez vos e-mails</T>
              <T>Nous avons envoyé un lien de connexion à <T tresGras>{email.trim()}</T>.</T>
              <T gris>Touchez le lien dans l’e-mail : vous serez connecté. Pensez à regarder dans les indésirables.</T>
            </View>
            {message}
            <Bouton clair titre={occupe ? 'Envoi…' : 'Renvoyer le lien'} onPress={lienEmail} desactive={occupe} />
            <Pressable onPress={() => { setEtape('accueil'); setErreur(''); }}><T gras style={{ textAlign: 'center', textDecorationLine: 'underline' }}>Changer d’adresse</T></Pressable>
          </>
        ) : (
          <>
            <View style={{ gap: 8 }}>
              <T tresGras style={{ fontSize: 24 }}>Confirmez votre e-mail</T>
              <T gris>Vous avez ouvert le lien sur un autre appareil : retapez l’adresse à laquelle vous l’avez reçu.</T>
            </View>
            <TextInput value={email} onChangeText={setEmail} placeholder="vous@exemple.fr" keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={st.champ} accessibilityLabel="Adresse e-mail" />
            {message}
            <Bouton titre={occupe ? 'Connexion…' : 'Me connecter'} onPress={() => terminerLien(email)} desactive={!emailOk || occupe} />
          </>
        )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  bascule: { flexDirection: 'row', backgroundColor: c.doux, borderRadius: 999, padding: 4, gap: 4 },
  choix: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 999 },
  champ: { height: 52, borderRadius: 12, backgroundColor: c.doux, paddingHorizontal: 16, fontSize: 17, fontFamily: f.gras, color: c.texte },
  code: { fontSize: 28, letterSpacing: 10, textAlign: 'center' },
  connecte: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 13, borderWidth: 1.5, borderColor: c.ligne, backgroundColor: '#fff' },
  fournisseur: { height: 54, borderRadius: 13, borderWidth: 1.5, borderColor: c.ligne, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#fff' },
});
