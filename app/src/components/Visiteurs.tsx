import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { EVENEMENTS, mesuresDemo, PAGES, type JourMesures } from '../mesure';
import * as B from '../services/backend';
import { MODE_DEMO } from '../store';
import { couleurs as c } from '../theme';
import { Chip, T } from './ui';

// Ce que font les visiteurs (mesure anonyme) : visites, du passage à l'achat, pages vues, clics
export function Visiteurs() {
  const [jours, setJours] = useState<JourMesures[] | null>(MODE_DEMO ? mesuresDemo() : null);
  const [erreur, setErreur] = useState('');
  const [per, setPer] = useState<1 | 7 | 30>(7);
  useEffect(() => { if (!MODE_DEMO) B.equipeStats().then((r) => setJours(r.jours)).catch((e) => setErreur((e as Error).message)); }, []);
  if (erreur) return <T style={{ color: c.alerte }}>{erreur}</T>;
  if (!jours) return <T gris>Chargement…</T>;
  const depuis = new Date(Date.now() - 4 * 3600_000 - (per - 1) * 86400_000).toISOString().slice(0, 10);
  const e: Record<string, number> = {}, p: Record<string, number> = {};
  for (const j of jours.filter((x) => x.jour >= depuis)) {
    for (const [k, v] of Object.entries(j.e)) e[k] = (e[k] ?? 0) + v;
    for (const [k, v] of Object.entries(j.p)) p[k] = (p[k] ?? 0) + v;
  }
  const visites = e.visite ?? 0;
  const tunnel: [string, number][] = [['Visites', visites], ['Étals ouverts', p.etal ?? 0], ['Ajouts au panier', e.ajout_panier ?? 0], ['Réservations', e.reservation ?? 0]];
  const max = Math.max(1, ...tunnel.map((x) => x[1]));
  const pages = Object.entries(p).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const clics = (Object.keys(EVENEMENTS) as (keyof typeof EVENEMENTS)[]).filter((k) => !['visite', 'ajout_panier', 'reservation'].includes(k) && e[k]).map((k) => [EVENEMENTS[k], e[k]] as const);
  return (
    <View style={{ gap: 10 }}>
      {MODE_DEMO ? <T gris petit>Démo : vos propres clics sur cet appareil.</T> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip titre="Aujourd’hui" actif={per === 1} onPress={() => setPer(1)} />
        <Chip titre="7 jours" actif={per === 7} onPress={() => setPer(7)} />
        <Chip titre="30 jours" actif={per === 30} onPress={() => setPer(30)} />
      </View>
      <T tresGras>Du passage à l’achat</T>
      {tunnel.map(([t, n]) => (
        <View key={t} style={{ gap: 3 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>{t}</T><T tresGras>{n}{t !== 'Visites' && visites ? '  · ' + Math.round((n / visites) * 100) + ' %' : ''}</T></View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.doux }}><View style={{ height: 8, borderRadius: 4, width: `${(n / max) * 100}%`, backgroundColor: c.marine }} /></View>
        </View>
      ))}
      <T tresGras style={{ marginTop: 6 }}>Pages les plus vues</T>
      {pages.length ? pages.map(([k, n]) => <Ligne key={k} a={PAGES[k as keyof typeof PAGES] ?? k} b={n} />) : <T gris>Rien pour l’instant.</T>}
      {clics.length ? <T tresGras style={{ marginTop: 6 }}>Clics</T> : null}
      {clics.map(([a, n]) => <Ligne key={a} a={a} b={n} />)}
    </View>
  );
}

function Ligne({ a, b }: { a: string; b: number }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: c.ligne }}><T>{a}</T><T tresGras>{b}</T></View>;
}
