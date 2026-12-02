// Menu du haut sur ordinateur (remplace la barre d'onglets du bas des téléphones).
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { LARGEUR_MAX, MARGE } from '../ecran';
import { useApp } from '../store';
import { couleurs as c } from '../theme';
import { IcCompte } from './icones';
import { Logo, Rond, T } from './ui';

export function BarreHaut({ state, descriptors, navigation }: BottomTabBarProps) {
  const app = useApp();
  return (
    <View style={{ backgroundColor: c.fond, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
      <View style={{ width: '100%', maxWidth: LARGEUR_MAX, alignSelf: 'center', paddingHorizontal: MARGE, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 28 }}>
        <Pressable accessibilityRole="link" accessibilityLabel="Accueil" onPress={() => router.navigate('/(client)')}><Logo /></Pressable>
        <View style={{ flexDirection: 'row', gap: 4, flex: 1 }} accessibilityRole="tablist">
          {state.routes.map((r, i) => {
            const o = descriptors[r.key].options;
            // onglet masqué par expo-router (href: null), par ex. « Besoins » hors professionnels
            if ((o.tabBarItemStyle as { display?: string } | undefined)?.display === 'none') return null;
            const actif = state.index === i;
            const Icone = o.tabBarIcon;
            const badge = o.tabBarBadge;
            return (
              <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: actif }}
                onPress={() => { const ev = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!actif && !ev.defaultPrevented) navigation.navigate(r.name, r.params); }}
                style={(etat) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
                  actif ? { backgroundColor: c.marine } : (etat as { hovered?: boolean }).hovered ? { backgroundColor: c.doux } : null]}>
                {Icone ? Icone({ focused: actif, color: actif ? '#fff' : c.gris, size: 20 }) : null}
                <T gras style={{ color: actif ? '#fff' : c.texte, fontSize: 15 }}>{String(o.title ?? r.name)}</T>
                {badge ? <View style={{ backgroundColor: actif ? '#fff' : c.accent, borderRadius: 999, minWidth: 20, paddingHorizontal: 6, alignItems: 'center' }}><T tresGras style={{ fontSize: 11, color: c.texte }}>{String(badge)}</T></View> : null}
              </Pressable>
            );
          })}
        </View>
        {app.e.session ? <Rond label="Mon compte" onPress={() => router.push('/compte')}><IcCompte /></Rond>
          : <Pressable accessibilityRole="button" onPress={() => router.push('/connexion')} style={{ backgroundColor: c.marine, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 }}><T tresGras style={{ fontSize: 14, color: '#fff' }}>{app.e.profilIncomplet ? 'Terminer l’inscription' : 'Se connecter'}</T></Pressable>}
      </View>
    </View>
  );
}
