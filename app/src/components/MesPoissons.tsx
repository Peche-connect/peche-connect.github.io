// « Mes poissons préférés » : le client coche les poissons qu'il aime ;
// dès qu'un pêcheur (n'importe lequel, ou seulement un de ses favoris) en met en vente, il reçoit une notification.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ESPECES } from '../data/demo';
import { useApp } from '../store';
import { couleurs as c } from '../theme';
import { Chip, T } from './ui';

const COURANTS = 8; // les premiers poissons de la liste, montrés d'office

export function MesPoissons({ cadre = true }: { cadre?: boolean }) {
  const app = useApp();
  const [tout, setTout] = useState(false);
  const suivis = app.e.suivis;
  const favoris = app.e.favoris.length;
  // les poissons déjà choisis restent visibles, même repliés
  const montres = tout ? ESPECES : [...new Set([...ESPECES.slice(0, COURANTS), ...suivis])];
  return (
    <View style={[{ gap: 10 }, cadre ? { borderWidth: 1, borderColor: c.ligne, borderRadius: 16, padding: 14 } : null]}>
      <View style={{ gap: 2 }}>
        <T tresGras style={{ fontSize: 17 }}>Mes poissons préférés</T>
        <T gris>Dès qu’un pêcheur en met en vente, vous recevez une notification.</T>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {montres.map((x) => { const oui = suivis.includes(x); return <Chip key={x} titre={(oui ? '✓ ' : '') + x} actif={oui} onPress={() => app.suivre(x, !oui)} />; })}
      </View>
      <Pressable onPress={() => setTout(!tout)} accessibilityRole="button">
        <T gras style={{ color: c.marine, textDecorationLine: 'underline' }}>{tout ? 'Moins de poissons' : 'Voir tous les poissons (' + ESPECES.length + ')'}</T>
      </Pressable>
      {suivis.length ? (
        <View style={{ gap: 6 }}>
          <T gras>Prévenez-moi quand ils arrivent chez…</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Choix titre="Tous les pêcheurs" actif={app.e.alertesDe !== 'favoris'} onPress={() => app.choisirAlertes('tous')} />
            <Choix titre="Mes pêcheurs favoris" detail={favoris ? favoris + ' suivi' + (favoris > 1 ? 's' : '') : 'Aucun pour l’instant'} actif={app.e.alertesDe === 'favoris'} onPress={() => app.choisirAlertes('favoris')} />
          </View>
          {app.e.alertesDe === 'favoris' && !favoris ? <T gris petit>Touchez « Suivre ce pêcheur » sur un étal pour l’ajouter à vos favoris.</T> : null}
        </View>
      ) : null}
    </View>
  );
}

function Choix({ titre, detail, actif, onPress }: { titre: string; detail?: string; actif: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: actif }}
      style={{ flex: 1, borderRadius: 12, padding: 12, borderWidth: actif ? 2 : 1, borderColor: actif ? c.marine : c.ligne, backgroundColor: actif ? c.doux : '#fff' }}>
      <T tresGras>{titre}</T>{detail ? <T gris petit>{detail}</T> : null}
    </Pressable>
  );
}
