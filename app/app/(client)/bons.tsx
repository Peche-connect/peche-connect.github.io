import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Apparition } from '../../src/components/Mouvement';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pastille, T, Vide } from '../../src/components/ui';
import { euro, kg } from '../../src/format';
import { useApp } from '../../src/store';
import { couleurs as c } from '../../src/theme';

export default function MesBons() {
  const app = useApp();
  const bons = app.e.session ? app.mesBons() : [];
  const pre = (app.e.session ? app.mesPrecommandes() : []).filter((p) => p.statut !== 'annulee').reverse();
  const enCours = bons.filter((b) => b.statut === 'reserve' || b.statut === 'a_payer');
  const passes = bons.filter((b) => b.statut !== 'reserve' && b.statut !== 'a_payer');
  const etat = (p: typeof pre[number]) => p.statut === 'en_attente' ? 'En attente du retour du pêcheur' : p.statut === 'convertie' ? 'Arrivé : ' + kg(p.kgServi ?? p.kg) + ' mis de côté, à payer' : 'Pas servi' + (p.raison ? ' (' + p.raison + ')' : '') + ' : rien débité';
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.fond }}>
      <T tresGras style={{ fontSize: 24, padding: 16 }}>Mes bons</T>
      <ScrollView>
        {!app.e.session ? <Vide titre="Vos bons de retrait" texte={app.e.profilIncomplet ? "Vous êtes connecté : il reste à choisir votre espace (particulier, professionnel ou pêcheur)." : "Connectez-vous pour réserver et retrouver ici vos bons avec leur code."} action={app.e.profilIncomplet ? 'Terminer l’inscription' : 'Se connecter'} onAction={() => router.push({ pathname: '/connexion', params: { retour: '/(client)/bons' } })} /> : null}
        {pre.length ? (
          <View style={{ padding: 16, gap: 8, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
            <T tresGras style={{ fontSize: 17 }}>Réservé avant la sortie</T>
            {pre.map((p) => (
              <Pressable key={p.id} onPress={() => (p.bonCode ? router.push({ pathname: '/bon/[code]', params: { code: p.bonCode } }) : router.push({ pathname: '/sortie/[id]', params: { id: p.etalId } }))} style={{ gap: 2, paddingVertical: 6 }}>
                <T><T tresGras>{p.espece} · {kg(p.kg)}</T> · étal de {app.etal(p.etalId)?.pecheur ?? '…'}</T>
                <T petit style={{ color: p.statut === 'convertie' ? c.alerte : c.gris }}>{etat(p)}</T>
              </Pressable>
            ))}
          </View>
        ) : null}
        {app.e.session && !bons.length && !pre.length ? <Vide titre="Aucun bon pour l’instant" texte="Quand vous réservez, votre bon de retrait apparaît ici avec son code." action="Voir les étals" onAction={() => router.navigate('/(client)')} /> : null}
        {enCours.length ? <T tresGras style={st.h2}>À retirer</T> : null}
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          {enCours.map((b, i) => {
            const e = app.etal(b.etalId);
            const etape = b.statut === 'a_payer' ? 0 : 1; // 0 : à régler, 1 : réservé, rendez-vous au port
            return (
              <Apparition key={b.code} delai={i * 90}>
                <Pressable accessibilityRole="button" accessibilityLabel={'Ouvrir le bon ' + b.code} onPress={() => router.push({ pathname: '/bon/[code]', params: { code: b.code } })} style={st.carte}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <View style={{ gap: 2, flex: 1 }}>
                      <T gras gris petit style={{ letterSpacing: 1 }}>{b.statut === 'a_payer' ? 'COMMANDE' : 'CODE À DONNER'}</T>
                      <T tresGras style={{ fontSize: 34, letterSpacing: -0.5 }}>{b.code}</T>
                    </View>
                    <Pastille texte={b.creneau} />
                  </View>
                  <T tresGras>Étal de {e?.pecheur ?? '—'} · {e?.port ?? ''}</T>
                  <T gris petit>{app.resume(b.lignes)}</T>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    {[0, 1, 2, 3].map((k) => <View key={k} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: k <= etape ? c.marine : c.ligne }} />)}
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <T tresGras petit style={{ color: b.statut === 'a_payer' ? c.alerte : c.texte }}>{b.statut === 'a_payer' ? 'À régler pour confirmer' : 'Rendez-vous au port · pesée devant vous'}</T>
                    <T tresGras style={{ color: c.marine }}>Ouvrir ›</T>
                  </View>
                </Pressable>
              </Apparition>
            );
          })}
        </View>
        {passes.length ? <T tresGras style={[st.h2, { marginTop: enCours.length ? 12 : 0 }]}>Historique</T> : null}
        {passes.map((b) => {
          const e = app.etal(b.etalId);
          return (
            <Pressable key={b.code} onPress={() => router.push({ pathname: '/bon/[code]', params: { code: b.code } })} style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 3, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <T tresGras style={{ flex: 1 }}>{e?.pecheur ?? '—'} · {e?.port ?? ''}</T>
                <T gris petit>{b.code}</T>
              </View>
              <T gris petit>{app.resume(b.lignes)}</T>
              <T petit style={{ color: b.statut === 'retire' ? c.vert : c.gris }}>{b.statut === 'annule' ? 'Annulé · ' + (b.montantPaye ? euro(b.montantPaye) + ' débités (absence)' : 'rien débité') : 'Retiré · payé ' + euro(b.montantPaye ?? 0) + (b.rembourse ? ' · remboursé ' + euro(b.rembourse) : '')}</T>
              {b.statut === 'retire' && !b.avis ? <T tresGras petit style={{ color: c.marine }}>Donner mon avis ›</T> : null}
            </Pressable>
          );
        })}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  h2: { fontSize: 17, paddingHorizontal: 16, marginBottom: 10 },
  carte: { borderWidth: 1, borderColor: c.ligne, borderRadius: 18, padding: 16, gap: 6, backgroundColor: '#fff' },
});
