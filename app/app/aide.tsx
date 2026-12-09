import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvatarPecheur } from '../src/components/AvatarPecheur';
import { Chip, EnTete, T } from '../src/components/ui';
import { AIDE, chercher, estComplexe, NOM_ASSISTANT, PASSER_A_L_EQUIPE, QUESTIONS_DEPART, type Reponse } from '../src/data/aide';
import { mesurer } from '../src/mesure';
import { SITE } from '../src/partage';
import { useApp } from '../src/store';
import { SOCIETE } from '../src/societe';
import { couleurs as c, polices as f } from '../src/theme';

type Bulle = { de: 'moi' | 'lui'; texte: string; lien?: Reponse['lien']; equipe?: string; choix?: Reponse[] };

// Adresse du relais qui envoie la question par e-mail à l'équipe (Cloudflare, functions/api/aide-equipe.js)
const RELAIS = (Platform.OS === 'web' ? '' : SITE) + '/api/aide-equipe';
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

// « Une personne de l'équipe va vous répondre » : e-mail du visiteur, puis envoi
function VersEquipe({ question, echange }: { question: string; echange: string[] }) {
  const app = useApp();
  const [email, setEmail] = useState(app.e.session?.email ?? '');
  const [etat, setEtat] = useState<'' | 'envoi' | 'envoye' | 'messagerie' | 'email'>('');
  const envoyer = async () => {
    const e = email.trim();
    if (!EMAIL.test(e)) { setEtat('email'); return; }
    setEtat('envoi');
    try {
      const r = await fetch(RELAIS, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: e, question, echange, site: '' }) });
      if (r.ok) { setEtat('envoye'); mesurer('aide_equipe'); return; }
      if (r.status === 400) { setEtat('email'); return; }
    } catch { /* relais injoignable : messagerie du téléphone */ }
    setEtat('messagerie');
    Linking.openURL('mailto:' + SOCIETE.contact + '?subject=' + encodeURIComponent('Question pour l’équipe') + '&body=' + encodeURIComponent(question + '\n\nMon e-mail : ' + e));
  };
  if (etat === 'envoye') return <T tresGras>C’est envoyé ! Réponse par e-mail à {email.trim()}.</T>;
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

// Petit assistant d'aide : questions fréquentes, sans IA (réponses écrites par l'équipe)
export default function Aide() {
  const [bulles, setBulles] = useState<Bulle[]>([{ de: 'lui', texte: 'Bonjou ! Moi c’est ' + NOM_ASSISTANT + '. Une question ? Touchez-en une ou écrivez-la.' }]);
  const [texte, setTexte] = useState('');
  const [deja, setDeja] = useState<string[]>([]);
  const defil = useRef<ScrollView>(null);

  const ajouter = (...n: Bulle[]) => { setBulles((b) => [...b, ...n]); setTimeout(() => defil.current?.scrollToEnd({ animated: true }), 50); };
  const [derniere, setDerniere] = useState('');
  const repondre = (question: string, r: Reponse, ecrite = question) => {
    ajouter({ de: 'moi', texte: question }, { de: 'lui', texte: r.reponse, lien: r.lien, equipe: r.equipe ? ecrite : undefined });
    setDeja((d) => [...d, r.id]);
  };
  // Question écrite : la réponse si on est sûr, sinon les questions les plus proches, sinon l'équipe prend le relais
  const envoyer = () => {
    const q = texte.trim(); if (!q) return; setTexte(''); setDerniere(q);
    const res = chercher(q);
    if (!res) ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: PASSER_A_L_EQUIPE, equipe: q });
    else if ('reponse' in res) repondre(q, res.reponse);
    else if (estComplexe(q)) ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: PASSER_A_L_EQUIPE, equipe: q, choix: res.proches });
    else ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: 'Vous voulez dire :', choix: res.proches });
  };
  const autreChose = () => ajouter({ de: 'moi', texte: 'Autre chose' }, { de: 'lui', texte: PASSER_A_L_EQUIPE, equipe: derniere || 'Question sans texte' });
  const echange = bulles.slice(-8).map((b) => (b.de === 'moi' ? 'Visiteur : ' : NOM_ASSISTANT + ' : ') + b.texte);
  const suggestions = (deja.length ? AIDE.map((r) => r.id).filter((id) => !deja.includes(id)) : QUESTIONS_DEPART).slice(0, 6);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnTete titre={NOM_ASSISTANT} sousTitre="L’aide de Pêche Connect" fermer />
      <ScrollView ref={defil} contentContainerStyle={{ padding: 16, gap: 10 }}>
        {bulles.map((b, i) => b.de === 'lui' ? (
          <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', maxWidth: '88%' }}>
            <AvatarPecheur taille={34} bord={false} />
            <View style={{ backgroundColor: c.doux, borderRadius: 16, borderBottomLeftRadius: 4, padding: 12, gap: 8, flexShrink: 1 }}>
              <T>{b.texte}</T>
              {b.equipe ? <VersEquipe question={b.equipe} echange={echange} /> : null}
              {b.equipe && b.choix ? <T style={{ color: c.gris, marginTop: 4 }}>Ou peut-être :</T> : null}
              {b.choix?.map((r) => <Pressable key={r.id} onPress={() => repondre(r.question, r, derniere)} accessibilityRole="button"><T tresGras style={{ color: c.marine }}>{r.question} ›</T></Pressable>)}
              {b.choix && !b.equipe ? <Pressable onPress={autreChose} accessibilityRole="button"><T tresGras style={{ color: c.gris }}>Autre chose : demander à l’équipe ›</T></Pressable> : null}
              {b.lien ? <Pressable onPress={() => router.push(b.lien!.vers as never)} accessibilityRole="link"><T tresGras style={{ color: c.marine }}>{b.lien.titre} ›</T></Pressable> : null}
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
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: c.ligne }}>
        <TextInput value={texte} onChangeText={setTexte} onSubmitEditing={envoyer} placeholder="Votre question…" placeholderTextColor={c.grisClair} returnKeyType="send" accessibilityLabel="Votre question"
          style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: c.doux, paddingHorizontal: 16, fontSize: 16, fontFamily: f.normal, color: c.texte }} />
        <Pressable onPress={envoyer} accessibilityRole="button" accessibilityLabel="Envoyer" style={{ height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: c.marine, justifyContent: 'center' }}>
          <T tresGras style={{ color: '#fff' }}>Envoyer</T>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
