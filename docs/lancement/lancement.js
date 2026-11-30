// Liste d'attente : enregistrée dans Firestore (collection « listeAttente »), écriture seule.
// Personne ne peut relire la liste depuis le site : elle se consulte dans la console Firebase.
// La configuration (projet, clé publique) vient de /lancement/config.js, écrit au moment de publier le site.
(function () {
  var form = document.getElementById('formulaire');
  var message = document.getElementById('message');
  var merci = document.getElementById('merci');
  var bouton = form.querySelector('button[type="submit"]');
  var cfg = window.PECHE_CONNECT || {};

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // numéros de Martinique et de métropole : 10 chiffres, ou +596 / +33
  var TEL = /^(\+?(596|33)|0)[1-9](\d{8})$/;

  function erreur(t) { message.textContent = t; }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    erreur('');
    var d = new FormData(form);
    if (d.get('site')) { form.hidden = true; merci.hidden = false; return; } // robot
    var prenom = String(d.get('prenom') || '').trim();
    var contact = String(d.get('contact') || '').trim();
    var commune = String(d.get('commune') || '').trim();
    var profil = String(d.get('profil') || 'particulier');
    var tel = contact.replace(/[\s.()-]/g, '');
    if (!prenom || /[\d<>@/:]/.test(prenom)) return erreur('Indiquez votre prénom (sans chiffres).');
    if (!EMAIL.test(contact) && !TEL.test(tel)) return erreur('Indiquez une adresse e-mail ou un numéro de téléphone valide.');
    if (!commune || /[\d<>@/:]/.test(commune)) return erreur('Indiquez votre commune.');
    if (!d.get('consentement')) return erreur('Cochez la case pour que nous puissions vous prévenir.');
    if (!cfg.projet || !cfg.cle) return erreur('Les inscriptions ouvrent très bientôt. En attendant : contact@peche-connect.fr');

    var champs = {
      profil: { stringValue: profil },
      prenom: { stringValue: prenom.slice(0, 40) },
      contact: { stringValue: EMAIL.test(contact) ? contact.toLowerCase().slice(0, 120) : tel },
      type: { stringValue: EMAIL.test(contact) ? 'email' : 'telephone' },
      commune: { stringValue: commune.slice(0, 40) },
      consentement: { booleanValue: true },
      creeLe: { timestampValue: new Date().toISOString() },
    };
    bouton.disabled = true;
    bouton.textContent = 'Envoi…';
    var url = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projet) +
      '/databases/(default)/documents/listeAttente?key=' + encodeURIComponent(cfg.cle);
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: champs }) })
      .then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        form.hidden = true;
        merci.hidden = false;
        merci.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function () {
        erreur('L’envoi n’a pas marché. Vérifiez votre connexion et réessayez.');
        bouton.disabled = false;
        bouton.textContent = 'M’inscrire';
      });
  });
})();
