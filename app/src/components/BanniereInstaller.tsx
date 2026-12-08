// Bannière « Ajoutez Pêche Connect à votre écran d'accueil » (site ouvert sur téléphone, pas encore installé).
// iPhone : les deux gestes à faire dans Safari. Android : bouton d'installation du navigateur quand il existe.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { couleurs as c } from '../theme';
import { estEcranAccueil, estIos, estMobile } from '../web';
import { T } from './ui';
import { mesurer } from '../mesure';

const CLE = 'banniere-installer-fermee';
const PAUSE_JOURS = 14; // fermée : revient deux semaines plus tard

type InvitationAndroid = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let invitation: InvitationAndroid | null = null;
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e as InvitationAndroid; });
}

/** Icône « Partager » de Safari (carré ouvert et flèche vers le haut) */
function IcPartager() {
  return (
    <Svg width={18} height={22} viewBox="0 0 18 22" accessibilityLabel="icône Partager">
      <Path d="M9 1v13M4.5 5.5 9 1l4.5 4.5" stroke={c.marine} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M6 9H3a1.5 1.5 0 0 0-1.5 1.5v8.5A1.5 1.5 0 0 0 3 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-8.5A1.5 1.5 0 0 0 15 9h-3" stroke={c.marine} strokeWidth={2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Icône « Sur l'écran d'accueil » (carré avec un +) */
function IcAjouter() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" accessibilityLabel="icône Ajouter">
      <Rect x={1.5} y={1.5} width={17} height={17} rx={4} stroke={c.marine} strokeWidth={2} fill="none" />
      <Path d="M10 6v8M6 10h8" stroke={c.marine} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function BanniereInstaller() {
  const [visible, setVisible] = useState(false);
  const ios = estIos();

  useEffect(() => {
    if (Platform.OS !== 'web' || !estMobile() || estEcranAccueil()) return;
    AsyncStorage.getItem(CLE).then((v) => {
      const fermeeLe = v ? Number(v) : 0;
      setVisible(!fermeeLe || Date.now() - fermeeLe > PAUSE_JOURS * 86400000);
    }).catch(() => setVisible(true));
  }, []);

  if (!visible) return null;
  const fermer = () => { setVisible(false); AsyncStorage.setItem(CLE, String(Date.now())).catch(() => {}); };
  const installerAndroid = async () => {
    if (!invitation) return;
    mesurer('installer');
    await invitation.prompt();
    const { outcome } = await invitation.userChoice;
    invitation = null;
    if (outcome === 'accepted') setVisible(false);
  };

  return (
    <View style={{ marginHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: c.ligne, padding: 14, gap: 10, backgroundColor: '#fff' }} accessibilityRole="summary">
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T tresGras style={{ fontSize: 16 }}>Installez Pêche Connect sur votre téléphone</T>
          <T gris petit>Une icône sur l’écran d’accueil, l’appli en plein écran{ios ? ' et les alertes d’arrivage' : ''}. Gratuit, sans passer par l’App Store.</T>
        </View>
        <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer" hitSlop={12}>
          <T tresGras style={{ fontSize: 18, color: c.gris }}>✕</T>
        </Pressable>
      </View>
      {ios ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T tresGras style={{ width: 18 }}>1</T>
            <T style={{ flex: 1 }}>Dans Safari, touchez <T tresGras>Partager</T></T>
            <IcPartager />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T tresGras style={{ width: 18 }}>2</T>
            <T style={{ flex: 1 }}>Choisissez <T tresGras>Sur l’écran d’accueil</T>, puis <T tresGras>Ajouter</T></T>
            <IcAjouter />
          </View>
        </View>
      ) : invitation ? (
        <Pressable onPress={installerAndroid} accessibilityRole="button" style={{ backgroundColor: c.marine, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
          <T tresGras style={{ color: c.surMarine }}>Installer l’appli</T>
        </Pressable>
      ) : (
        <T>Dans le menu du navigateur <T tresGras>⋮</T>, choisissez <T tresGras>Ajouter à l’écran d’accueil</T>.</T>
      )}
    </View>
  );
}
