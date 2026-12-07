// Écran d'appel par Internet entre le client et le pêcheur : aucun numéro de téléphone n'est échangé.
// En démo, l'appel est simulé (pas de son).
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { demarrerAppel, type Appareil, type Appel } from '../../src/appel';
import { IcCasque, IcHautParleur, IcMicro, IcMicroCoupe, IcRaccrocher } from '../../src/components/icones';
import { Feuille, T } from '../../src/components/ui';
import { MODE_DEMO, useApp } from '../../src/store';
import { couleurs as c } from '../../src/theme';

type Etat = 'connexion' | 'sonne' | 'en-cours' | 'termine' | 'erreur';
const duree = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

export default function EcranAppel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const conv = app.e.convs[id];
  const moiPecheur = app.e.session?.role === 'pecheur';
  const etal = conv ? app.etal(conv.etalId) : undefined;
  const nom = moiPecheur ? (conv?.client ?? 'Client') : (etal?.pecheur ?? 'Pêcheur');
  const [etat, setEtat] = useState<Etat>('connexion');
  const [message, setMessage] = useState('');
  const [micro, setMicro] = useState(true);
  const [hp, setHp] = useState(false);
  // choix du micro et de la sortie du son (écouteurs, Bluetooth…)
  const [audio, setAudio] = useState<{ micros: Appareil[]; sorties: Appareil[]; sortiesChoisissables: boolean } | null>(null);
  const [choix, setChoix] = useState<{ micro?: string; sortie?: string }>({});
  const [secondes, setSecondes] = useState(0);
  const appel = useRef<Appel | null>(null);

  useEffect(() => {
    let fini = false;
    (async () => {
      try {
        const p = await app.preparerAppel(id);
        if (fini) return;
        if (!p) { // démo : l'autre « décroche » au bout de 2 secondes
          setEtat('sonne'); setTimeout(() => !fini && setEtat('en-cours'), 2000); return;
        }
        setEtat(p.reponse ? 'connexion' : 'sonne');
        appel.current = await demarrerAppel(p, (present) => setEtat(present ? 'en-cours' : 'termine'));
        if (fini) appel.current.raccrocher();
      } catch (e) { setMessage((e as Error).message); setEtat('erreur'); }
    })();
    return () => { fini = true; appel.current?.raccrocher(); appel.current = null; };
  }, [id]);
  useEffect(() => {
    if (etat !== 'en-cours') return;
    const t = setInterval(() => setSecondes((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [etat]);
  // l'autre a raccroché : retour automatique à la conversation
  useEffect(() => { if (etat === 'termine') { const t = setTimeout(() => router.canGoBack() ? router.back() : router.replace('/'), 1500); return () => clearTimeout(t); } }, [etat]);

  const raccrocher = async () => { await appel.current?.raccrocher(); appel.current = null; setEtat('termine'); };
  const texte = {
    connexion: 'Connexion…', sonne: 'Appel en cours… ' + nom + ' est prévenu', 'en-cours': duree(secondes),
    termine: 'Appel terminé', erreur: message,
  }[etat];

  const ouvrirAudio = async () => {
    if (MODE_DEMO || !appel.current) { // démo : appareils d'exemple
      setAudio({ micros: [{ id: 'm1', nom: 'Micro du téléphone' }, { id: 'm2', nom: 'Écouteurs avec micro' }],
        sorties: [{ id: 'ecouteur', nom: 'Téléphone (à l’oreille)' }, { id: 'hp', nom: 'Haut-parleur' }, { id: 'bt', nom: 'Écouteurs Bluetooth' }], sortiesChoisissables: true });
      return;
    }
    setAudio(await appel.current.appareils());
  };
  const choisirSortie = async (id: string) => {
    setChoix((x) => ({ ...x, sortie: id })); setHp(id === 'hp');
    await appel.current?.choisirSortie(id);
  };
  const enAppel = etat !== 'erreur' && etat !== 'termine';
  // haut-parleur : dans l'appli installée (et en démo) ; sur le site, c'est le téléphone qui choisit
  const boutonHp = Platform.OS !== 'web' || MODE_DEMO;

  const Bouton = ({ label, actif, onPress, children }: { label: string; actif?: boolean; onPress: () => void; children: React.ReactNode }) => (
    <View style={{ alignItems: 'center', gap: 8, width: 96 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!actif }} onPress={onPress}
        style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: actif ? '#fff' : 'rgba(255,255,255,0.16)' }}>
        {children}
      </Pressable>
      <T petit gras style={{ color: '#fff', textAlign: 'center' }}>{label}</T>
    </View>
  );
  const Ligne = ({ nom, actif, onPress }: { nom: string; actif: boolean; onPress: () => void }) => (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: actif }} onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.ligne }}>
      <T gras style={{ flex: 1 }}>{nom}</T>{actif ? <T tresGras style={{ color: c.marine }}>✓</T> : null}
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.marine }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 }}>
        <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
          <T tresGras style={{ fontSize: 44, color: '#fff' }}>{nom.slice(0, 1).toUpperCase()}</T>
        </View>
        <T tresGras style={{ fontSize: 28, color: '#fff' }}>{nom}</T>
        <T style={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center', fontSize: 17 }} accessibilityLiveRegion="polite">{texte}</T>
        {!micro && enAppel ? <T gras petit style={{ color: '#fff', backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>Votre micro est coupé</T> : null}
        <T petit style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginTop: 8 }}>
          {MODE_DEMO ? 'Démo : appel simulé, sans son.' : 'Appel par Internet : vos numéros restent masqués.'}
        </T>
      </View>
      {enAppel ? (
        <View style={{ gap: 28, paddingBottom: 40, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            <Bouton label={micro ? 'Couper le micro' : 'Micro coupé'} actif={!micro} onPress={() => { const v = !micro; setMicro(v); appel.current?.micro(v); }}>
              {micro ? <IcMicro couleur="#fff" taille={30} /> : <IcMicroCoupe couleur={c.marine} taille={30} />}
            </Bouton>
            {boutonHp ? (
              <Bouton label="Haut-parleur" actif={hp} onPress={() => { const v = !hp; setHp(v); setChoix((x) => ({ ...x, sortie: v ? 'hp' : 'ecouteur' })); appel.current?.hautParleur(v); }}>
                <IcHautParleur couleur={hp ? c.marine : '#fff'} taille={30} />
              </Bouton>
            ) : null}
            <Bouton label="Audio" onPress={ouvrirAudio}><IcCasque couleur="#fff" taille={30} /></Bouton>
          </View>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Raccrocher" onPress={raccrocher}
              style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: '#d92d20' }}>
              <IcRaccrocher couleur="#fff" taille={34} />
            </Pressable>
            <T petit gras style={{ color: '#fff' }}>Raccrocher</T>
          </View>
        </View>
      ) : (
        <View style={{ alignItems: 'center', paddingBottom: 40 }}>
          <Bouton label="Fermer" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}><T tresGras style={{ fontSize: 26, color: '#fff' }}>✕</T></Bouton>
        </View>
      )}
      <Feuille visible={!!audio} onFermer={() => setAudio(null)} titre="Son de l’appel">
        {audio ? (
          <View style={{ gap: 6 }}>
            <T tresGras style={{ fontSize: 16, marginTop: 4 }}>Écouter sur</T>
            {audio.sortiesChoisissables ? audio.sorties.map((x) => (
              <Ligne key={x.id} nom={x.nom} actif={(choix.sortie ?? (hp ? 'hp' : audio.sorties[0]?.id)) === x.id} onPress={() => choisirSortie(x.id)} />
            )) : <T gris>Sur iPhone, le son sort là où le téléphone l’envoie : touchez l’icône AirPlay du centre de contrôle pour choisir vos écouteurs.</T>}
            {audio.micros.length ? (
              <>
                <T tresGras style={{ fontSize: 16, marginTop: 14 }}>Micro</T>
                {audio.micros.map((x) => (
                  <Ligne key={x.id} nom={x.nom} actif={(choix.micro ?? audio.micros[0].id) === x.id} onPress={() => { setChoix((y) => ({ ...y, micro: x.id })); appel.current?.choisirMicro(x.id); }} />
                ))}
              </>
            ) : <T gris petit style={{ marginTop: 10 }}>Écouteurs filaires ou Bluetooth : ils sont utilisés automatiquement dès qu’ils sont branchés.</T>}
          </View>
        ) : null}
      </Feuille>
    </SafeAreaView>
  );
}
