import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ecrireFil, type Fil, marquerVus, mesFils, ouvrirFil } from '../src/aideFils';
import { AvatarPecheur } from '../src/components/AvatarPecheur';
import { Chip, EnTete, T } from '../src/components/ui';
import { AIDE, chercher, estComplexe, NOM_ASSISTANT, PASSER_A_L_EQUIPE, QUESTIONS_DEPART, type Reponse } from '../src/data/aide';
import { mesurer } from '../src/mesure';
import { SITE } from '../src/partage';
import { useApp } from '../src/store';
import { SOCIETE } from '../src/societe';
import { couleurs as c, polices as f } from '../src/theme';

// de : 'moi' (visiteur), 'lui' (Tonton Mano), 'equipe' (une personne de l'équipe)
type Bulle = { de: 'moi' | 'lui' | 'equipe'; texte: string; lien?: Reponse['lien']; equipe?: string; choix?: Reponse[] };

// Relais qui prévient l'équipe par e-mail (Cloudflare, functions/api/aide-equipe.js)
const RELAIS = (Platform.OS === 'web' ? '' : SITE) + '/api/aide-equipe';
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const prevenirParMail = (corps: object) => fetch(RELAIS, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...corps, site: '' }) });

// « Une personne de l'équipe va vous répondre » : e-mail du visiteur, la question est enregistrée,
// l'équipe est prévenue par e-mail et répond ici même.
function VersEquipe({ question, echange, onOuvert }: { question: string; echange: string[]; onOuvert: (id: string) => void }) {
  const app = useApp();
  const [email, setEmail] = useState(app.e.session?.email ?? '');
  const [etat, setEtat] = useState<'' | 'envoi' | 'envoye' | 'messagerie' | 'email'>('');
  const envoyer = async () => {
    const e = email.trim();
    if (!EMAIL.test(e)) { setEtat('email'); return; }
    setEtat('envoi');
    let enregistre = false;
    try { onOuvert(await ouvrirFil(e, question, echange)); enregistre = true; } catch { /* serveur injoignable : e-mail seul */ }
    try {
      const r = await prevenirParMail({ email: e, question, echange });
      if (r.status === 400 && !enregistre) { setEtat('email'); return; }
      if (r.ok || enregistre) { setEtat('envoye'); mesurer('aide_equipe'); return; }
    } catch { if (enregistre) { setEtat('envoye'); mesurer('aide_equipe'); return; } }
    setEtat('messagerie');
    Linking.openURL('mailto:' + SOCIETE.contact + '?subject=' + encodeURIComponent('Question pour l’équipe') + '&body=' + encodeURIComponent(question + '\n\nMon e-mail : ' + e));
  };
  if (etat === 'envoye') return <T tresGras>C’est envoyé ! La réponse de l’équipe s’affichera ici.</T>;
  if (etat === 'messagerie') return <T tresGras>Votre messagerie s’ouvre : il reste à appuyer sur Envoyer.</T>;
  return (
    <View style={{ gap: 8 }}>
      <TextInput value={email} onChangeText={(t) => { setEmail(t); if (etat === 'email') setEtat(''); }} placeholder="Votre e-mail" placeholderTextColor={c.grisClair}
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Votre e-mail" onSubmitEditing={envoyer}
        style={{ height: 44, borderRadius: 12, backgroundColor: c.fond, paddingHorizontal: 12, fontSize: 16, fontFamily: f.normal, color: c.texte, borderWidth: 1, borderColor: etat === 'email' ? c.alerte : c.ligne }} />
      {etat === 'email' ? <T style={{ color: c.alerte }}>Adresse e-mail à vérifier</T> : null}
      <Pressable onPress={envoyer} disabled={etat === 'envoi'} accessibilityRole="button" style={{ height: 44, borderRadius: 22, backgroundColor: c.marine, justifyContent: 'center', alignItems: 'center', opacity: etat === 'envoi' ? 0.6 : 1 }}>
        <T tresGras style={{ color: '#fff' }}>{etat === 'envoi' ? 'Envoi…' : 'Envoyer à l’équipe'}</T>
      </Pressable>
    </View>
  );
}

// Messages d'une question déjà posée à l'équipe, sous forme de bulles
const bullesDuFil = (fl: Fil, depuis = 0): Bulle[] => fl.messages.slice(depuis).map((m) => ({ de: m.de === 'equipe' ? 'equipe' : 'moi', texte: m.texte }));

// Petit assistant d'aide : questions fréquentes (sans IA) et, si besoin, l'équipe qui répond dans le chat
export default function Aide() {
  const accueil: Bulle = { de: 'lui', texte: 'Bonjou ! Moi c’est ' + NOM_ASSISTANT + '. Une question ? Touchez-en une ou écrivez-la.' };
  const [bulles, setBulles] = useState<Bulle[]>([accueil]);
  const [texte, setTexte] = useState('');
  const [deja, setDeja] = useState<string[]>([]);
  const [derniere, setDerniere] = useState('');
  const [filActif, setFilActif] = useState<string | null>(null); // la conversation avec l'équipe en cours
  const connus = useRef<Record<string, number>>({});
  const defil = useRef<ScrollView>(null);
  const enBas = () => setTimeout(() => defil.current?.scrollToEnd({ animated: true }), 50);
  const ajouter = (...n: Bulle[]) => { setBulles((b) => [...b, ...n]); enBas(); };

  // Réponses de l'équipe : l'historique à l'ouverture, puis les nouvelles toutes les 20 s
  const relever = useCallback(async (premier: boolean) => {
    try {
      const { fils } = await mesFils();
      if (!fils.length) return;
      if (premier) {
        const histoire = fils.flatMap((fl) => [...bullesDuFil(fl)]);
        fils.forEach((fl) => { connus.current[fl.id] = fl.messages.length; });
        setBulles([accueil, ...histoire]);
        const ouvert = [...fils].reverse().find((fl) => fl.statut !== 'close' && fl.messages[fl.messages.length - 1]?.de === 'equipe');
        if (ouvert) setFilActif(ouvert.id);
        enBas();
      } else {
        for (const fl of fils) {
          const n = connus.current[fl.id] ?? fl.messages.length;
          const nouveaux = fl.messages.slice(n).filter((m) => m.de === 'equipe');
          connus.current[fl.id] = fl.messages.length;
          if (nouveaux.length) { ajouter(...nouveaux.map((m): Bulle => ({ de: 'equipe', texte: m.texte }))); setFilActif(fl.id); }
        }
      }
      await marquerVus(fils);
    } catch { /* hors ligne : on réessaiera */ }
  }, []);
  useEffect(() => {
    relever(true);
    const t = setInterval(() => relever(false), 20000);
    return () => clearInterval(t);
  }, [relever]);

  const repondre = (question: string, r: Reponse, ecrite = question) => {
    setFilActif(null);
    ajouter({ de: 'moi', texte: question }, { de: 'lui', texte: r.reponse, lien: r.lien, equipe: r.equipe ? ecrite : undefined });
    setDeja((d) => [...d, r.id]);
  };
  const envoyer = async () => {
    const q = texte.trim(); if (!q) return; setTexte('');
    // En conversation avec l'équipe : le message part à l'équipe
    if (filActif) {
      ajouter({ de: 'moi', texte: q });
      try { await ecrireFil(filActif, q); connus.current[filActif] = (connus.current[filActif] ?? 0) + 1; }
      catch { ajouter({ de: 'lui', texte: 'Le message n’est pas parti. Vérifiez votre connexion et réessayez.' }); }
      return;
    }
    // Sinon : la réponse si on est sûr, sinon les questions les plus proches, sinon l'équipe prend le relais
    setDerniere(q);
    const res = chercher(q);
    if (!res) ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: PASSER_A_L_EQUIPE, equipe: q });
    else if ('reponse' in res) repondre(q, res.reponse);
    else if (estComplexe(q)) ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: PASSER_A_L_EQUIPE, equipe: q, choix: res.proches });
    else ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: 'Vous voulez dire :', choix: res.proches });
  };
  const autreChose = () => ajouter({ de: 'moi', texte: 'Autre chose' }, { de: 'lui', texte: PASSER_A_L_EQUIPE, equipe: derniere || 'Question sans texte' });
  const echange = bulles.slice(-8).map((b) => (b.de === 'moi' ? 'Visiteur : ' : b.de === 'equipe' ? 'Équipe : ' : NOM_ASSISTANT + ' : ') + b.texte);
  const suggestions = (deja.length ? AIDE.map((r) => r.id).filter((id) => !deja.includes(id)) : QUESTIONS_DEPART).slice(0, 6);
  const ouvert = (id: string) => { connus.current[id] = 1; };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre={NOM_ASSISTANT} sousTitre="L’aide de Pêche Connect" fermer />
      <ScrollView ref={defil} contentContainerStyle={{ padding: 16, gap: 10 }}>
        {bulles.map((b, i) => b.de === 'lui' ? (
          <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', maxWidth: '88%' }}>
            <AvatarPecheur taille={34} bord={false} />
            <View style={{ backgroundColor: c.doux, borderRadius: 16, borderBottomLeftRadius: 4, padding: 12, gap: 8, flexShrink: 1 }}>
              <T>{b.texte}</T>
              {b.equipe ? <VersEquipe question={b.equipe} echange={echange} onOuvert={ouvert} /> : null}
              {b.equipe && b.choix ? <T style={{ color: c.gris, marginTop: 4 }}>Ou peut-être :</T> : null}
              {b.choix?.map((r) => <Pressable key={r.id} onPress={() => repondre(r.question, r, derniere)} accessibilityRole="button"><T tresGras style={{ color: c.marine }}>{r.question} ›</T></Pressable>)}
              {b.choix && !b.equipe ? <Pressable onPress={autreChose} accessibilityRole="button"><T tresGras style={{ color: c.gris }}>Autre chose : demander à l’équipe ›</T></Pressable> : null}
              {b.lien ? <Pressable onPress={() => router.push(b.lien!.vers as never)} accessibilityRole="link"><T tresGras style={{ color: c.marine }}>{b.lien.titre} ›</T></Pressable> : null}
            </View>
          </View>
        ) : b.de === 'equipe' ? (
          <View key={i} style={{ maxWidth: '88%', gap: 4 }}>
            <T petit tresGras style={{ color: c.marine, marginLeft: 4 }}>L’équipe Pêche Connect</T>
            <View style={{ backgroundColor: '#fff', borderWidth: 1.5, borderColor: c.marine, borderRadius: 16, borderBottomLeftRadius: 4, padding: 12 }}>
              <T>{b.texte}</T>
            </View>
          </View>
        ) : (
          <View key={i} style={{ alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: c.marine, borderRadius: 16, borderBottomRightRadius: 4, padding: 12 }}>
            <T style={{ color: '#fff' }}>{b.texte}</T>
          </View>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {suggestions.map((id) => { const r = AIDE.find((x) => x.id === id)!; return <Chip key={id} titre={r.question} onPress={() => repondre(r.question, r)} />; })}
        </View>
      </ScrollView>
      {filActif ? (
        <Pressable onPress={() => setFilActif(null)} accessibilityRole="button" style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 }}>
          <T petit tresGras style={{ color: c.marine }}>Vous écrivez à l’équipe</T>
          <T petit style={{ color: c.gris }}>Revenir à {NOM_ASSISTANT} ›</T>
        </Pressable>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: filActif ? 0 : 1, borderTopColor: c.ligne }}>
        <TextInput value={texte} onChangeText={setTexte} onSubmitEditing={envoyer} placeholder={filActif ? 'Répondre à l’équipe…' : 'Votre question…'} placeholderTextColor={c.grisClair} returnKeyType="send" accessibilityLabel="Votre question"
          style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: c.doux, paddingHorizontal: 16, fontSize: 16, fontFamily: f.normal, color: c.texte }} />
        <Pressable onPress={envoyer} accessibilityRole="button" accessibilityLabel="Envoyer" style={{ height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: c.marine, justifyContent: 'center' }}>
          <T tresGras style={{ color: '#fff' }}>Envoyer</T>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
