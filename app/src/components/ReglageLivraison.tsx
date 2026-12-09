import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { euro } from '../format';
import { useApp } from '../store';
import { couleurs as c, polices as f } from '../theme';
import type { Etal } from '../types';
import { IcLivraison } from './icones';
import { Bouton, Chip, Feuille, Stepper, T } from './ui';

const HEURES = ['Vers 10 h', 'Vers 11 h', 'Vers 12 h', 'L’après-midi'];

// Pêcheur : livre ou non, où, à quelle heure (facultatif), surcoût (Pêche Connect ne prend rien dessus)
export function ReglageLivraison({ etal: e }: { etal: Etal }) {
  const app = useApp();
  const [ouvert, setOuvert] = useState(false);
  const [livre, setLivre] = useState(!!e.livraison);
  const [zone, setZone] = useState(e.livraison?.zone ?? e.port);
  const [heure, setHeure] = useState<string | undefined>(e.livraison?.heure);
  const [frais, setFrais] = useState(e.livraison?.frais ?? 5);
  const ouvrir = () => { setLivre(!!e.livraison); setZone(e.livraison?.zone ?? e.port); setHeure(e.livraison?.heure); setFrais(e.livraison?.frais ?? 5); setOuvert(true); };
  const enregistrer = async () => {
    const ok = await app.reglerLivraison(e.id, livre ? { zone: zone.trim() || e.port, heure, frais } : null);
    if (ok) setOuvert(false);
  };
  const l = e.livraison;
  return (
    <>
      <Pressable onPress={ouvrir} accessibilityRole="button" accessibilityLabel="Réglage de la livraison"
        style={{ flex: 1, minHeight: 70, borderRadius: 14, backgroundColor: c.doux, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8 }}>
        <IcLivraison />
        <T gras numberOfLines={1}>{l ? 'Je livre ✓' : 'Livraison'}</T>
        {l ? <T gris petit numberOfLines={1}>{[l.zone, l.frais ? '+' + euro(l.frais) : 'offerte'].join(' · ')}</T> : null}
      </Pressable>
      <Feuille visible={ouvert} onFermer={() => setOuvert(false)} titre="Livraison">
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip titre="Je ne livre pas" actif={!livre} onPress={() => setLivre(false)} />
            <Chip titre="Je livre" actif={livre} onPress={() => setLivre(true)} />
          </View>
          {livre ? (
            <>
              <View style={{ gap: 6 }}>
                <T gras>Où ?</T>
                <TextInput value={zone} onChangeText={setZone} placeholder="Ex. Le Robert, Le Lamentin" maxLength={60} accessibilityLabel="Zone de livraison"
                  style={{ height: 52, borderRadius: 12, backgroundColor: c.doux, paddingHorizontal: 16, fontSize: 16, fontFamily: f.gras, color: c.texte }} />
              </View>
              <View style={{ gap: 6 }}>
                <T gras>À quelle heure ? (facultatif)</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Chip titre="Pas d’heure" actif={!heure} onPress={() => setHeure(undefined)} />
                  {HEURES.map((h) => <Chip key={h} titre={h} actif={heure === h} onPress={() => setHeure(h)} />)}
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T gras>Surcoût</T>
                <Stepper valeur={frais ? euro(frais) : 'Offerte'} onMoins={() => setFrais((x) => Math.max(0, x - 0.5))} onPlus={() => setFrais((x) => Math.min(30, x + 0.5))} />
              </View>
              <T gris petit>Le surcoût est pour vous : pas de commission.</T>
            </>
          ) : null}
          <Bouton titre="Enregistrer" onPress={enregistrer} />
        </View>
      </Feuille>
    </>
  );
}
