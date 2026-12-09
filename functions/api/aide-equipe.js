// Cloudflare Pages Function : une question que Tonton Mano ne sait pas traiter est envoyée par e-mail à l'équipe.
// Envoi gratuit par Brevo (offre gratuite : 300 e-mails par jour), sans aucune clé dans le site.
// Variables à définir dans Cloudflare Pages > Paramètres > Variables et secrets :
//   BREVO_API_KEY      (secret)  clé API Brevo (compte Brevo gratuit au nom de la société)
//   AIDE_DESTINATAIRE  (texte)   adresse de l'équipe, ex. contact@peche-connect.fr
//   AIDE_EXPEDITEUR    (texte)   adresse d'envoi validée dans Brevo, ex. contact@peche-connect.fr
// Sans clé : répond 503 et l'appli propose d'écrire à l'équipe depuis la messagerie du téléphone.

const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;
const nettoyer = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const json = (statut, corps) => new Response(JSON.stringify(corps), { status: statut, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  // Même site seulement (pas d'envoi depuis une autre page web)
  const origine = request.headers.get('origin');
  if (origine && new URL(origine).host !== new URL(request.url).host) return json(403, { erreur: 'origine' });
  if (Number(request.headers.get('content-length') || 0) > 8000) return json(413, { erreur: 'trop long' });

  let d;
  try { d = await request.json(); } catch { return json(400, { erreur: 'format' }); }
  if (d.site) return json(200, { ok: true }); // champ piège rempli par les robots : on ignore sans le dire
  const email = nettoyer(d.email, 254);
  const question = nettoyer(d.question, 1500);
  const echange = Array.isArray(d.echange) ? d.echange.slice(-8).map((l) => nettoyer(l, 400)).join('\n') : '';
  if (!EMAIL.test(email)) return json(400, { erreur: 'email' });
  if (question.length < 3) return json(400, { erreur: 'question' });

  const cle = env.BREVO_API_KEY, vers = env.AIDE_DESTINATAIRE, de = env.AIDE_EXPEDITEUR;
  if (!cle || !vers || !de) return json(503, { erreur: 'pas configuré' });

  const texte = 'Nouvelle question posée à Tonton Mano\n\n'
    + 'De : ' + email + '\n'
    + 'Question :\n' + question + '\n\n'
    + (echange ? 'Échange avec Tonton Mano :\n' + echange + '\n\n' : '')
    + 'Répondez depuis l’Espace équipe › Questions des visiteurs : la réponse s’affiche dans son chat.\n'
    + 'Ou répondez simplement à ce mail : la réponse part directement chez la personne.';
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Tonton Mano · Pêche Connect', email: de },
        to: [{ email: vers }],
        replyTo: { email },
        subject: 'Question pour l’équipe : ' + question.slice(0, 60).replace(/\s+/g, ' '),
        textContent: texte,
      }),
    });
    if (!r.ok) return json(502, { erreur: 'envoi' });
    return json(200, { ok: true });
  } catch { return json(502, { erreur: 'envoi' }); }
}

export const onRequest = () => json(405, { erreur: 'méthode' });
