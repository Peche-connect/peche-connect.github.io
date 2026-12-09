import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';
import { cloreFil, type FilEquipe, filsEquipe, repondreFil } from '../aideFils';
import { MODE_DEMO } from '../store';
import { couleurs as c, polices as f } from '../theme';
import { T } from './ui';

const quand = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const ETIQUETTE = { ouverte: 'À répondre', repondue: 'Répondu', close: 'Close' } as const;

// Questions confiées à l'équipe par Tonton Mano : on répond ici, le visiteur voit la réponse dans son chat
export function QuestionsVisiteurs() {
  const [fils, setFils] = useState<FilEquipe[] | null>(null);
  const [erreur, setErreur] = useState('');
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [brouillon, setBrouillon] = useState('');
  const [occupe, setOccupe] = useState(false);
  const charger = useCallback(async () => {
    try { setFils(await filsEquipe()); setErreur(''); } catch (e) { setErreur((e as Error).message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);

  const agir = async (f: () => Promise<unknown>) => {
    setOccupe(true);
    try { await f(); setBrouillon(''); await charger(); } catch (e) { setErreur((e as Error).message); }
    setOccupe(false);
  };

  if (erreur && !fils) return <T style={{ color: c.alerte }}>{erreur}</T>;
  if (!fils) return <T gris>Chargement…</T>;
  if (!fils.length) return <T gris>{MODE_DEMO ? 'Aucune question. Essayez : posez une question compliquée à Tonton Mano, puis revenez ici.' : 'Aucune question pour l’instant.'}</T>;
  return (
    <View style={{ gap: 10 }}>
      {erreur ? <T style={{ color: c.alerte }}>{erreur}</T> : null}
      {fils.map((fl) => {
        const deplie = ouvert === fl.id;
        return (
          <View key={fl.id} style={{ borderWidth: 1, borderColor: fl.statut === 'ouverte' ? c.marine : c.ligne, borderRadius: 14, padding: 12, gap: 8 }}>
            <Pressable onPress={() => { setOuvert(deplie ? null : fl.id); setBrouillon(''); }} accessibilityRole="button" style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <T tresGras style={{ flex: 1 }} numberOfLines={deplie ? undefined : 2}>{fl.question}</T>
                <T petit tresGras style={{ color: fl.statut === 'ouverte' ? c.marine : c.gris }}>{ETIQUETTE[fl.statut]}</T>
              </View>
              <T petit gris>{fl.email} · {quand(fl.majLe)}</T>
            </Pressable>
            {deplie ? (
              <View style={{ gap: 8 }}>
                {fl.messages.slice(1).map((m, i) => (
                  <View key={i} style={{ alignSelf: m.de === 'equipe' ? 'flex-end' : 'flex-start', maxWidth: '90%', backgroundColor: m.de === 'equipe' ? c.marine : c.doux, borderRadius: 12, padding: 10 }}>
                    <T style={{ color: m.de === 'equipe' ? '#fff' : c.texte }}>{m.texte}</T>
                  </View>
                ))}
                {fl.statut !== 'close' ? (
                  <>
                    <TextInput value={brouillon} onChangeText={setBrouillon} placeholder="Votre réponse…" placeholderTextColor={c.grisClair} multiline accessibilityLabel="Votre réponse"
                      style={{ minHeight: 80, borderRadius: 12, borderWidth: 1, borderColor: c.ligne, padding: 10, fontSize: 16, fontFamily: f.normal, color: c.texte, textAlignVertical: 'top' }} />
                    <Pressable onPress={() => brouillon.trim() && agir(() => repondreFil(fl.id, brouillon.trim()))} disabled={occupe || !brouillon.trim()} accessibilityRole="button"
                      style={{ height: 44, borderRadius: 22, backgroundColor: c.marine, justifyContent: 'center', alignItems: 'center', opacity: occupe || !brouillon.trim() ? 0.5 : 1 }}>
                      <T tresGras style={{ color: '#fff' }}>Répondre dans le chat</T>
                    </Pressable>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Pressable onPress={() => Linking.openURL('mailto:' + fl.email + '?subject=' + encodeURIComponent('Votre question à Pêche Connect') + '&body=' + encodeURIComponent((brouillon.trim() || '') + '\n\n> ' + fl.question))} accessibilityRole="link">
                        <T petit tresGras style={{ color: c.marine }}>Répondre par e-mail ›</T>
                      </Pressable>
                      <Pressable onPress={() => agir(() => cloreFil(fl.id))} accessibilityRole="button"><T petit tresGras style={{ color: c.gris }}>Clore</T></Pressable>
                    </View>
                  </>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
