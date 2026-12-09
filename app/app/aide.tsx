import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvatarPecheur } from '../src/components/AvatarPecheur';
import { Chip, EnTete, T } from '../src/components/ui';
import { AIDE, chercher, NOM_ASSISTANT, PAS_TROUVE, QUESTIONS_DEPART, type Reponse } from '../src/data/aide';
import { SOCIETE } from '../src/societe';
import { couleurs as c, polices as f } from '../src/theme';

type Bulle = { de: 'moi' | 'lui'; texte: string; lien?: Reponse['lien']; contact?: boolean; choix?: Reponse[] };

// Petit assistant d'aide : questions fréquentes, sans IA (réponses écrites par l'équipe)
export default function Aide() {
  const [bulles, setBulles] = useState<Bulle[]>([{ de: 'lui', texte: 'Bonjou ! Moi c’est ' + NOM_ASSISTANT + '. Une question ? Touchez-en une ou écrivez-la.' }]);
  const [texte, setTexte] = useState('');
  const [deja, setDeja] = useState<string[]>([]);
  const defil = useRef<ScrollView>(null);

  const ajouter = (...n: Bulle[]) => { setBulles((b) => [...b, ...n]); setTimeout(() => defil.current?.scrollToEnd({ animated: true }), 50); };
  const repondre = (question: string, r: Reponse) => { ajouter({ de: 'moi', texte: question }, { de: 'lui', texte: r.reponse, lien: r.lien }); setDeja((d) => [...d, r.id]); };
  // Question écrite : la réponse si on est sûr, sinon les questions les plus proches
  const envoyer = () => {
    const q = texte.trim(); if (!q) return; setTexte('');
    const res = chercher(q);
    if (!res) ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: PAS_TROUVE, contact: true });
    else if ('reponse' in res) repondre(q, res.reponse);
    else ajouter({ de: 'moi', texte: q }, { de: 'lui', texte: 'Vous voulez dire :', choix: res.proches, contact: true });
  };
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
              {b.choix?.map((r) => <Pressable key={r.id} onPress={() => repondre(r.question, r)} accessibilityRole="button"><T tresGras style={{ color: c.marine }}>{r.question} ›</T></Pressable>)}
              {b.lien ? <Pressable onPress={() => router.push(b.lien!.vers as never)} accessibilityRole="link"><T tresGras style={{ color: c.marine }}>{b.lien.titre} ›</T></Pressable> : null}
              {b.contact ? <Pressable onPress={() => Linking.openURL('mailto:' + SOCIETE.contact)} accessibilityRole="link"><T tresGras style={{ color: b.choix ? c.gris : c.marine }}>{b.choix ? 'Autre chose : écrire à l’équipe ›' : 'Écrire à l’équipe ›'}</T></Pressable> : null}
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
