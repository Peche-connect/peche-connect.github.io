import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { Figtree_500Medium, Figtree_700Bold, Figtree_800ExtraBold, useFonts } from '@expo-google-fonts/figtree';
import { Stack, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { mesurer, nomPage } from '../src/mesure';
import { StatusBar } from 'expo-status-bar';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LARGEUR_MAX, useGrandEcran } from '../src/ecran';
import { MagasinProvider, useApp } from '../src/store';
import { couleurs, polices } from '../src/theme';

function Contenu() {
  const { pret, e, effacerErreur } = useApp();
  const grand = useGrandEcran();
  if (!pret) return <View style={{ flex: 1, backgroundColor: couleurs.fond }} />;
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={({ route }) => ({
        headerShown: false,
        // sur ordinateur : pages centrées (étal, panier, bon…) au lieu d'être étirées sur tout l'écran
        contentStyle: !grand || route.name === '(client)' ? { backgroundColor: couleurs.fond }
          : { backgroundColor: couleurs.fond, width: '100%', maxWidth: route.name === '(pecheur)' || route.name === 'equipe' ? LARGEUR_MAX : 820, alignSelf: 'center' },
      })} />
      {e.erreur ? (
        // Message d'erreur du serveur (« Plus assez de thon… »), en haut de l'écran
        <SafeAreaView edges={['top']} style={{ position: 'absolute', left: 0, right: 0, top: 0 }} pointerEvents="box-none">
          <Pressable accessibilityRole="alert" onPress={effacerErreur} style={{ margin: 10, padding: 14, borderRadius: 12, backgroundColor: couleurs.alerte, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ flex: 1, color: '#fff', fontFamily: polices.gras, fontSize: 15 }}>{e.erreur}</Text>
            <Text style={{ color: '#fff', fontFamily: polices.tresGras, fontSize: 18 }}>✕</Text>
          </Pressable>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

// Mesure d'audience anonyme : une visite par ouverture, puis chaque page vue
let visiteComptee = false;
function Mesure() {
  const chemin = usePathname();
  useEffect(() => { if (!visiteComptee) { visiteComptee = true; mesurer('visite'); } }, []);
  useEffect(() => { mesurer('page', nomPage(chemin)); }, [chemin]);
  return null;
}

export default function Racine() {
  const [polices, erreurPolices] = useFonts({ BebasNeue_400Regular, Figtree_500Medium, Figtree_700Bold, Figtree_800ExtraBold });
  // Polices bloquées ou trop lentes : on affiche quand même (police du téléphone en secours) au bout de 3 s
  const [patience, setPatience] = useState(false);
  useEffect(() => { const t = setTimeout(() => setPatience(true), 3000); return () => clearTimeout(t); }, []);
  if (!polices && !erreurPolices && !patience) return <View style={{ flex: 1, backgroundColor: couleurs.fond }} />;
  return (
    <SafeAreaProvider>
      <MagasinProvider>
        <StatusBar style="dark" />
        <Mesure />
        <Contenu />
      </MagasinProvider>
    </SafeAreaProvider>
  );
}
