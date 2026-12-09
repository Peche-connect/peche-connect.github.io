// Île puis port, en pastilles (inscriptions pêcheur et pro)
import { useState } from 'react';
import { View } from 'react-native';
import { ILES, ileDe, type Ile, portsDe } from '../data/demo';
import { couleurs as c } from '../theme';
import { Chip } from './ui';

export function ChoixPortChips({ valeur, onChoisir }: { valeur?: string; onChoisir: (port: string) => void }) {
  const [ile, setIle] = useState<Ile>(ileDe(valeur));
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
        {ILES.map((x) => <Chip key={x} titre={x} actif={ile === x} onPress={() => setIle(x)} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {portsDe(ile).map((p) => <Chip key={p} titre={p} actif={valeur === p} onPress={() => onChoisir(p)} />)}
      </View>
    </View>
  );
}
