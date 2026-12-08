import { Image, View } from 'react-native';
import { couleurs as c } from '../theme';

// Visage du pêcheur Pêche Connect dans un rond (pose HD « salut », affichée sans retoucher le fichier)
export function AvatarPecheur({ taille = 40, bord = true }: { taille?: number; bord?: boolean }) {
  const k = taille / 175; // la tête occupe ~175 px de la pose
  return (
    <View style={{ width: taille, height: taille, borderRadius: taille / 2, overflow: 'hidden', backgroundColor: c.doux, borderWidth: bord ? 2 : 0, borderColor: '#fff' }}>
      <Image source={require('../../assets/personnage/hd/salut.png')} accessibilityIgnoresInvertColors
        style={{ position: 'absolute', width: 405 * k, height: 442 * k, left: -118 * k, top: -2 * k }} />
    </View>
  );
}
