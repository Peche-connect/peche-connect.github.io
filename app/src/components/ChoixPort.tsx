// Choisir son île puis son port (retrait près de…), avec « Me localiser »
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ILES, ileDe, type Ile, portsDe } from '../data/demo';
import { lieuChoisi, portParPosition } from '../localisation';
import { couleurs as c } from '../theme';
import { Chip, T } from './ui';

export function ChoixPort({ actuel, onChoisir, localiser = true }: { actuel?: string; onChoisir: (port: string) => void; localiser?: boolean }) {
  const [ile, setIle] = useState<Ile>(ileDe(actuel));
  const [recherche, setRecherche] = useState<'' | 'en-cours' | 'rate'>('');
  const choisir = (p: string) => { lieuChoisi(); onChoisir(p); };
  const meLocaliser = async () => {
    setRecherche('en-cours');
    const p = await portParPosition();
    if (p) { setRecherche(''); setIle(ileDe(p)); choisir(p); } else setRecherche('rate');
  };
  return (
    <View style={{ gap: 12 }}>
      {localiser ? (
        <Pressable accessibilityRole="button" onPress={meLocaliser} style={{ padding: 14, borderRadius: 14, backgroundColor: c.marine }}>
          <T tresGras style={{ color: '#fff' }}>{recherche === 'en-cours' ? 'Recherche de votre position…' : 'Me localiser'}</T>
          <T petit style={{ color: 'rgba(255,255,255,0.8)' }}>Le port le plus proche de vous, dans votre île</T>
        </Pressable>
      ) : null}
      {recherche === 'rate' ? <T gris petit>Position introuvable (refusée ou hors des Antilles) : choisissez votre île et votre port.</T> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {ILES.map((x) => <Chip key={x} titre={x} actif={ile === x} onPress={() => setIle(x)} />)}
      </View>
      <View>
        {portsDe(ile).map((p) => (
          <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: actuel === p }} onPress={() => choisir(p)}
            style={{ flexDirection: 'row', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
            <T tresGras style={{ flex: 1 }}>{p}</T>{actuel === p ? <T tresGras>✓</T> : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
