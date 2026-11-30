// Notifications : appli installée (service Expo Push, gratuit) et site / appli d'écran d'accueil
// (notifications web par Firebase Cloud Messaging, gratuit ; iPhone : iOS 16.4 et plus, appli ajoutée à l'écran d'accueil).
import { getMessaging } from 'firebase-admin/messaging';
import { db, FieldValue } from './commun';

export async function notifier(uids: string[], titre: string, texte: string, donnees: Record<string, string> = {}) {
  const ids = [...new Set(uids.filter(Boolean))];
  if (!ids.length || process.env.FUNCTIONS_EMULATOR === 'true') return 0;
  const profils = await Promise.all(ids.map((id) => db.doc('profils/' + id).get()));
  await notifierWeb(profils, titre, texte, donnees);
  const envois = profils.flatMap((p) => ((p.data()?.jetons ?? []) as string[]).map((to) => ({ to, uid: p.id, title: titre, body: texte, data: donnees, sound: 'default' })));
  for (let i = 0; i < envois.length; i += 100) {
    const lot = envois.slice(i, i + 100);
    try {
      const envoyer = (l: typeof lot) => fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(l.map(({ uid: _u, ...m }) => m)),
      });
      let r = await envoyer(lot);
      // un jeton défaillant ne doit pas bloquer les autres : en cas de refus du lot, envoi un par un
      if (!r.ok && lot.length > 1) { for (const m of lot) await envoyer([m]).catch(() => null); continue; }
      const res = (await r.json()) as { data?: { details?: { error?: string } }[] };
      // jetons périmés (appli désinstallée) : retirés du profil
      await Promise.all((res.data ?? []).map((d, k) => d.details?.error === 'DeviceNotRegistered'
        ? db.doc('profils/' + lot[k].uid).update({ jetons: FieldValue.arrayRemove(lot[k].to) }) : null));
    } catch (e) { console.error('notification', e); }
  }
  return envois.length;
}

// Notifications web : jetons Firebase Cloud Messaging rangés dans profils.jetonsWeb
async function notifierWeb(profils: FirebaseFirestore.DocumentSnapshot[], titre: string, texte: string, donnees: Record<string, string>) {
  const cibles = profils.flatMap((p) => ((p.data()?.jetonsWeb ?? []) as string[]).map((jeton) => ({ jeton, uid: p.id })));
  for (let i = 0; i < cibles.length; i += 500) {
    const lot = cibles.slice(i, i + 500);
    try {
      const r = await getMessaging().sendEach(lot.map(({ jeton }) => ({
        token: jeton,
        notification: { title: titre, body: texte },
        data: { ...donnees, lien: donnees.lien ?? '/' },
        webpush: { headers: { Urgency: 'high', TTL: '86400' }, fcmOptions: { link: donnees.lien ?? '/' } },
      })));
      // jetons périmés (notifications coupées, appli retirée de l'écran d'accueil) : retirés du profil
      await Promise.all(r.responses.map((x, k) => {
        const code = x.error?.code ?? '';
        return code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token'
          ? db.doc('profils/' + lot[k].uid).update({ jetonsWeb: FieldValue.arrayRemove(lot[k].jeton) }) : null;
      }));
    } catch (e) { console.error('notification web', e); }
  }
}
