// Petit assistant d'aide (sans IA) : questions fréquentes et réponses courtes.
// Le visiteur touche une question ou écrit la sienne : on cherche la réponse la plus proche par mots-clés.
import { euro, FRAIS_SERVICE, MARGE_EMPREINTE } from '../format';
import { REGLES_ANNULATION } from '../annulation';

const pct = (x: number) => Math.round(x * 100) + ' %';

// Nom du personnage (provisoire, à choisir par l'équipe)
export const NOM_ASSISTANT = 'Tonton Mano';

// equipe : la réponse propose aussi d'envoyer la question à l'équipe (problème, réclamation…)
export type Reponse = { id: string; question: string; reponse: string; mots: string[]; lien?: { titre: string; vers: string }; equipe?: boolean };

export const AIDE: Reponse[] = [
  { id: 'principe', question: 'Comment ça marche ?', mots: ['marche', 'fonctionne', 'principe', 'application', 'appli', 'pêche connect', 'peche connect'],
    reponse: 'Les pêcheurs publient leur pêche du jour. Vous réservez en ligne, vous payez, puis vous récupérez votre poisson au port. Réservez. Payez. Récupérez.' },
  { id: 'compte', question: 'Faut-il un compte ?', mots: ['compte', 'passe', 'oublie', 'inscrire', 'inscription', 'connecter', 'connexion', 'google', 'email', 'mail'],
    reponse: 'Pas pour regarder les étals. Le compte sert seulement à réserver : connexion avec Google ou un lien par e-mail, sans mot de passe.', lien: { titre: 'Se connecter', vers: '/connexion' } },
  { id: 'reserver', question: 'Comment réserver ?', mots: ['reserver', 'reservation', 'commander', 'commande', 'acheter', 'panier', 'ajouter'],
    reponse: 'Ouvrez l’étal d’un pêcheur, touchez « Ajouter » sur le poisson voulu, puis « Voir mon panier ». Choisissez le créneau et payez : votre bon de retrait arrive tout de suite.' },
  { id: 'payer', question: 'Comment je paie ?', mots: ['payer', 'paiement', 'carte', 'bancaire', 'apple pay', 'prix', 'securise', 'stripe', 'debit', 'debite', 'bloque', 'montant', 'cher'],
    reponse: 'Par carte bancaire ou Apple Pay, paiement sécurisé par Stripe. On bloque le montant estimé + ' + Math.round(MARGE_EMPREINTE * 100) + ' %, puis seul le poids réel pesé au port est débité. Le reste est libéré.' },
  { id: 'frais', question: 'Y a-t-il des frais ?', mots: ['frais', 'commission', 'service', 'cout', 'combien', 'gratuit'],
    reponse: 'Des frais de service de ' + euro(FRAIS_SERVICE) + ' par réservation. Le prix du poisson est celui fixé par le pêcheur.' },
  { id: 'retrait', question: 'Comment récupérer mon poisson ?', mots: ['recuperer', 'retrait', 'retirer', 'port', 'adresse', 'ou', 'chercher', 'bon', 'code', 'qr', 'pesee', 'peser'],
    reponse: 'Allez au port à l’heure choisie et montrez votre bon (QR ou code à 6 chiffres). Le pêcheur pèse, et seul le poids réel est débité. L’adresse exacte s’affiche sur le bon après le paiement.', lien: { titre: 'Mes bons', vers: '/(client)/bons' } },
  { id: 'livraison', question: 'Peut-on se faire livrer ?', mots: ['livraison', 'livrer', 'livre', 'domicile', 'maison', 'apporter'],
    reponse: 'Oui, quand le pêcheur le propose : un petit camion « Livraison » s’affiche sur son étal, avec la zone, l’heure et le supplément. Cochez « Livraison » dans le panier et donnez votre adresse.' },
  { id: 'annuler', question: 'Puis-je annuler ?', mots: ['annuler', 'annulation', 'rembourser', 'remboursement', 'retard', 'absent', 'empeche'],
    reponse: 'Oui, gratuitement jusqu’à ' + REGLES_ANNULATION.annulationClientAvantMin + ' min avant l’heure limite de retrait, depuis votre bon. Si le pêcheur n’a plus le poisson, rien ne vous est débité.' },
  { id: 'coupe', question: 'Entier, vidé ou en filets ?', mots: ['filet', 'filets', 'darne', 'darnes', 'tranche', 'tranches', 'vide', 'ecaille', 'entier', 'coupe', 'decoupe', 'nettoye'],
    reponse: 'Chaque pêcheur propose ses façons : entier, écaillé et vidé, en tranches, en darnes ou en filets. Le prix au kilo de chaque façon est affiché sur son étal.' },
  { id: 'frais-poisson', question: 'Le poisson est-il frais ?', mots: ['frais', 'fraicheur', 'peche', 'quand', 'aujourd hui', 'matin', 'arrive', 'debarque', 'origine', 'zone', 'chlordecone'],
    reponse: 'Oui : chaque étal montre l’heure de débarquement, et « Moins d’1 h » signale les arrivées toutes fraîches. L’origine et la façon de pêcher sont sous « Origine et pêche ».' },
  { id: 'especes', question: 'Quels poissons trouve-t-on ?', mots: ['poisson', 'espece', 'thon', 'vivaneau', 'thazard', 'dorade', 'marlin', 'coulirou', 'balaou', 'colas', 'chatrou', 'lambi', 'langouste', 'volant', 'bonite', 'carangue', 'barracuda', 'saumon', 'requin', 'raie', 'disponible', 'dispo', 'stock', 'reste'],
    reponse: 'Ça dépend de la pêche du jour. Ouvrez les étals de votre île pour voir ce qui est arrivé, avec les kilos encore disponibles.' },
  { id: 'quantite', question: 'Combien de kilos ?', mots: ['kilo', 'kilos', 'kg', 'quantite', 'limite', 'maximum', 'minimum', 'gramme', 'grammes', 'beaucoup'],
    reponse: 'Pas de limite : prenez ce qu’il vous faut, tant que le pêcheur en a. Le poids exact est pesé au port.' },
  { id: 'horaires', question: 'À quelle heure ?', mots: ['heure', 'horaire', 'ouvert', 'ferme', 'dimanche', 'lundi', 'samedi', 'jour', 'jours', 'tard', 'midi', 'soir', 'creneau'],
    reponse: 'Les pêcheurs vendent à leur retour de mer, selon la pêche. L’heure d’arrivée et l’heure limite de retrait sont sur chaque étal.' },
  { id: 'alertes', question: 'Être prévenu d’un arrivage', mots: ['alerte', 'prevenu', 'prevenir', 'notification', 'prefere', 'preferes', 'suivre', 'favori', 'precommande', 'precommander', 'demain'],
    reponse: 'Cochez vos poissons préférés : vous êtes prévenu dès qu’ils arrivent. Vous pouvez aussi suivre un pêcheur, ou faire une précommande pour un autre jour.', lien: { titre: 'Mes poissons préférés', vers: '/(client)/besoins' } },
  { id: 'iles', question: 'Dans quelles îles ?', mots: ['ile', 'iles', 'martinique', 'guadeloupe', 'saint martin', 'saint barth', 'barthelemy', 'antilles', 'commune', 'ville'],
    reponse: 'Martinique, Guadeloupe, Saint-Martin et Saint-Barthélemy. Votre île est trouvée par la localisation du téléphone ; vous pouvez la changer avec « Retrait près de ».' },
  { id: 'contact-pecheur', question: 'Contacter le pêcheur', mots: ['contacter', 'message', 'messagerie', 'appeler', 'appel', 'telephone', 'numero', 'parler', 'joindre'],
    reponse: 'Après la réservation, une messagerie s’ouvre avec le pêcheur (messages, vocaux, appel). Les numéros restent masqués des deux côtés.' },
  { id: 'pecheur', question: 'Je suis pêcheur', mots: ['pecheur', 'pecheurs', 'vendre', 'vente', 'devenir', 'marin', 'bateau', 'yole', 'professionnel'],
    reponse: 'Inscription gratuite : prénom, port, bateau et numéro de marin. L’équipe vérifie, puis vous publiez votre arrivage en moins d’une minute et êtes payé automatiquement.', lien: { titre: 'Devenir pêcheur partenaire', vers: '/pecheurs' } },
  { id: 'pro', question: 'Restaurant ou poissonnerie', mots: ['restaurant', 'poissonnerie', 'pro', 'pros', 'siret', 'facture', 'traiteur', 'revendeur', 'gros', 'quantite'],
    reponse: 'Choisissez « Professionnel » à la connexion : SIRET et numéro d’acheteur, facture et note de vente à chaque achat, grosses quantités et précommandes.', lien: { titre: 'Créer un compte pro', vers: '/connexion' } },
  { id: 'avis', question: 'Les avis sont-ils vrais ?', mots: ['avis', 'note', 'etoile', 'etoiles', 'confiance', 'arnaque', 'fiable', 'securite', 'securise'],
    reponse: 'Oui : seul un client qui a vraiment retiré son poisson peut laisser un avis, dans les 14 jours.' },
  { id: 'installer', question: 'Installer l’appli', mots: ['installer', 'telecharger', 'appli', 'ecran', 'accueil', 'iphone', 'android', 'app store', 'play store', 'store'],
    reponse: 'Sur iPhone : ouvrez le site dans Safari, touchez Partager puis « Sur l’écran d’accueil ». Sur Android : menu ⋮ puis « Installer l’application ». Les applis App Store et Google Play arrivent bientôt.' },
  { id: 'donnees', question: 'Mes données', mots: ['donnees', 'rgpd', 'supprimer', 'supprimer mon compte', 'effacer', 'confidentialite', 'vie privee', 'cookie', 'cookies', 'localisation'],
    reponse: 'Pas de cookie publicitaire, votre position ne quitte pas le téléphone. Vous pouvez télécharger ou supprimer vos données dans Mon compte.', lien: { titre: 'Confidentialité', vers: '/legal/confidentialite' } },
  // ---- Commande et retrait ----
  { id: 'modifier', question: 'Modifier ma commande', mots: ['modifier', 'changer', 'ajouter', 'enlever', 'erreur', 'trompe', 'oublie', 'quantite'],
    reponse: 'Une réservation payée ne se modifie pas : annulez-la depuis votre bon (gratuit jusqu’à ' + REGLES_ANNULATION.annulationClientAvantMin + ' min avant l’heure limite), puis refaites-la. Pour un détail, écrivez au pêcheur dans la messagerie.' },
  { id: 'bon-perdu', question: 'Où est mon bon de retrait ?', mots: ['bon', 'perdu', 'retrouver', 'ticket', 'recu', 'mes bons', 'commande', 'confirmation'],
    reponse: 'Tous vos bons sont dans l’onglet « Mes bons », avec le code et le QR. Il faut être connecté avec le même compte.', lien: { titre: 'Mes bons', vers: '/(client)/bons' } },
  { id: 'qr', question: 'Souci avec le QR code', mots: ['qr', 'scanner', 'scan', 'marche pas', 'fonctionne pas', 'code', 'chiffres', 'batterie'],
    reponse: 'Pas de souci : donnez au pêcheur le code à 6 chiffres affiché sur votre bon, il le tape sur son téléphone.' },
  { id: 'retard', question: 'Je vais être en retard', mots: ['retard', 'tard', 'bouchon', 'embouteillage', 'attendre', 'avance', 'plus tot'],
    reponse: 'Prévenez le pêcheur dans la messagerie (« J’arrive dans 10 min »). Après l’heure limite, il peut vous déclarer absent ' + REGLES_ANNULATION.absentApresMin + ' min plus tard : ' + pct(REGLES_ANNULATION.penaliteAbsencePct) + ' du poisson réservé est alors débité.' },
  { id: 'absent', question: 'Et si je ne viens pas ?', mots: ['absent', 'pas venu', 'venir', 'oublie', 'rate', 'penalite', 'debite'],
    reponse: 'Si vous ne venez pas sans annuler, ' + pct(REGLES_ANNULATION.penaliteAbsencePct) + ' du poisson réservé est débité pour dédommager le pêcheur, le reste est libéré.' },
  { id: 'quelquun', question: 'Faire récupérer par un proche', mots: ['proche', 'a ma place', 'pour moi', 'autre personne', 'ami', 'mari', 'femme', 'enfant', 'collegue', 'voisin', 'envoyer', 'place'],
    reponse: 'Oui : il suffit de lui envoyer une capture de votre bon (code à 6 chiffres ou QR).' },
  { id: 'pesee', question: 'Comment se passe la pesée ?', mots: ['pesee', 'peser', 'poids', 'balance', 'gramme', 'exact', 'reel', 'plus', 'moins'],
    reponse: 'Le pêcheur pèse devant vous au port. Seul le poids réel est débité, jamais plus que le montant bloqué. Le reste est libéré automatiquement.' },
  { id: 'debloque', question: 'Quand l’argent bloqué est-il libéré ?', mots: ['libere', 'bloque', 'empreinte', 'rendu', 'recredite', 'compte bancaire', 'banque', 'jours'],
    reponse: 'Dès la pesée, la différence est libérée. Selon votre banque, elle peut mettre quelques jours à réapparaître sur votre compte.' },
  { id: 'probleme', question: 'J’ai un problème avec ma commande', mots: ['probleme', 'souci', 'reclamation', 'plainte', 'pas content', 'mauvais', 'abime', 'avarie', 'odeur', 'sent', 'mal', 'litige', 'pas recu', 'recu', 'arnaque'],
    reponse: 'Désolé ! Une personne de l’équipe va regarder votre commande et vous répondre. Laissez votre e-mail :', equipe: true },
  { id: 'bug', question: 'Un bug sur le site', mots: ['bug', 'bloque', 'marche pas', 'erreur', 'plante', 'page blanche', 'charge pas', 'lent', 'affiche pas'],
    reponse: 'Essayez de recharger la page ou de fermer puis rouvrir l’appli. Si ça continue, l’équipe va vous aider. Laissez votre e-mail :', equipe: true },

  // ---- Poisson ----
  { id: 'prix', question: 'Qui fixe les prix ?', mots: ['prix', 'fixe', 'negocier', 'negociation', 'moins cher', 'reduction', 'promo', 'promotion', 'cher'],
    reponse: 'Chaque pêcheur fixe son prix au kilo. Le prix affiché est celui payé, sans marchandage.' },
  { id: 'conservation', question: 'Comment conserver le poisson ?', mots: ['conserver', 'conservation', 'frigo', 'refrigerateur', 'glace', 'glaciere', 'congeler', 'congelateur', 'garder', 'combien de temps'],
    reponse: 'Venez avec une glacière. Au frigo (0 à 4 °C), mangez-le dans les 1 à 2 jours, ou congelez-le le jour même.' },
  { id: 'ciguatera', question: 'Et la ciguatéra ?', mots: ['ciguatera', 'gratte', 'intoxication', 'malade', 'toxique', 'danger', 'barracuda'],
    reponse: 'Certaines espèces (barracuda, carangue…) portent un repère « Vigilance » sur l’étal. En cas de doute, demandez conseil au pêcheur.' },
  { id: 'chlordecone', question: 'Et le chlordécone ?', mots: ['chlordecone', 'pollution', 'pollue', 'zone interdite', 'contamine'],
    reponse: 'La zone et la façon de pêcher sont indiquées sous « Origine et pêche ». Les pêcheurs inscrits sont des professionnels qui respectent les zones interdites.' },
  { id: 'saison', question: 'Lambi et langouste', mots: ['lambi', 'langouste', 'saison', 'fermeture', 'interdit', 'periode', 'oursin', 'chadron'],
    reponse: 'Pendant les périodes de fermeture, ces espèces ne peuvent pas être mises en vente : l’appli les bloque automatiquement.' },
  { id: 'en-mer', question: 'Réserver avant le retour du pêcheur', mots: ['en mer', 'sortie', 'retour', 'avant', 'pas encore', 'bateau', 'annonce'],
    reponse: 'Dans « En mer », des pêcheurs annoncent leur retour et les poissons visés. Réservez sans payer : vous êtes prévenu à leur arrivée pour régler.' },
  { id: 'precommande', question: 'Commander pour un autre jour', mots: ['precommande', 'precommander', 'demain', 'semaine', 'jour', 'evenement', 'fete', 'mariage', 'communion', 'avance'],
    reponse: 'Dans l’onglet « Précommande », dites quel poisson, quel jour et combien. Un pêcheur qui l’a vous répond, puis vous payez.', lien: { titre: 'Précommande', vers: '/(client)/besoins' } },
  { id: 'initiation', question: 'Partir en mer avec un pêcheur', mots: ['initiation', 'decouverte', 'sortie en mer', 'partir', 'embarquer', 'pescatourisme', 'touriste', 'experience'],
    reponse: 'Certains pêcheurs proposent une initiation à la pêche. Regardez « Initiation à la pêche » en bas de l’accueil et demandez une place.', lien: { titre: 'Initiations', vers: '/initiations' } },
  { id: 'carte', question: 'Voir les ports sur une carte', mots: ['carte', 'plan', 'map', 'ports', 'proche', 'pres', 'autour', 'distance'],
    reponse: 'L’onglet « Carte » montre les ports de votre île avec les arrivages du jour. Touchez un port pour voir ses étals.' },

  // ---- Pêcheurs ----
  { id: 'pecheur-paye', question: 'Quand le pêcheur est-il payé ?', mots: ['virement', 'argent', 'gagner', 'gain', 'reverse', 'stripe', 'compte'],
    reponse: 'Après chaque pesée, l’argent est versé automatiquement sur le compte du pêcheur par Stripe, moins une petite commission.' },
  { id: 'pecheur-papiers', question: 'Que faut-il pour s’inscrire comme pêcheur ?', mots: ['inscription', 'papiers', 'documents', 'numero de marin', 'marin', 'immatriculation', 'verification', 'carte professionnelle'],
    reponse: 'Votre prénom, votre port, votre bateau et son immatriculation, et votre numéro de marin. L’équipe vérifie, en général sous quelques jours.', lien: { titre: 'Devenir pêcheur partenaire', vers: '/pecheurs' } },
  { id: 'publier', question: 'Comment publier ma pêche ?', mots: ['publier', 'arrivage', 'mettre en vente', 'annonce', 'photo', 'kilos', 'prix'],
    reponse: 'Onglet « Arrivage » : ajoutez vos poissons, les kilos et le prix (ceux de la veille sont repris), puis « Mettre en vente ». Moins d’une minute.' },
  { id: 'commission', question: 'Votre commission', mots: ['commission', 'pourcentage', 'abonnement', 'gratuit', 'payant', 'tarif'],
    reponse: 'L’inscription est gratuite. Pêche Connect prend une petite commission sur chaque vente, détaillée dans les conditions. Aucune commission sur la livraison du pêcheur.', lien: { titre: 'Conditions', vers: '/legal/conditions' } },

  // ---- Compte et appli ----
  { id: 'gratuit', question: 'L’appli est-elle gratuite ?', mots: ['gratuit', 'gratuite', 'payer appli', 'abonnement', 'prix appli'],
    reponse: 'Oui. Vous payez seulement votre poisson et ' + euro(FRAIS_SERVICE) + ' de frais de service par réservation.' },
  { id: 'qui', question: 'Qui êtes-vous ?', mots: ['qui', 'equipe', 'societe', 'entreprise', 'createur', 'fondateur', 'histoire', 'projet'],
    reponse: 'Une petite équipe des Antilles qui veut rapprocher les pêcheurs et les gens d’ici : du poisson frais, payé au juste prix.', lien: { titre: 'Découvrir le projet', vers: '/lancement' } },
  { id: 'contact', question: 'Contacter l’équipe', mots: ['contacter', 'contact', 'parler a quelqu un', 'equipe', 'humain', 'personne', 'conseiller', 'service client', 'support', 'mail', 'parler'],
    reponse: 'Une personne de l’équipe va vous répondre. Laissez votre e-mail :', equipe: true },
  { id: 'texte', question: 'Agrandir le texte', mots: ['texte', 'ecriture', 'petit', 'grand', 'grossir', 'lire', 'vue', 'lunettes', 'taille'],
    reponse: 'Dans « Mon compte », choisissez l’affichage Grande ou Très grande.', lien: { titre: 'Mon compte', vers: '/compte' } },
  { id: 'partager', question: 'Partager un étal', mots: ['partager', 'partage', 'envoyer', 'whatsapp', 'lien', 'ami', 'famille'],
    reponse: 'Sur l’étal, touchez « Partager » : le lien part sur WhatsApp ou ailleurs, sans numéro ni adresse.' },
  { id: 'signaler', question: 'Signaler quelqu’un', mots: ['signaler', 'bloquer', 'insulte', 'harcelement', 'comportement', 'malhonnete'],
    reponse: 'Dans la conversation, touchez « Signaler » : l’équipe est prévenue et peut suspendre le compte.' },
];

export const QUESTIONS_DEPART = ['principe', 'reserver', 'payer', 'retrait', 'livraison', 'pecheur'];

const sansAccents = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// ---- Retrouver la question la plus proche (gratuit, tout se passe dans le téléphone) ----
// Tolère les fautes de frappe, les accents oubliés, le pluriel, quelques synonymes et mots créoles.

// Petits mots qui ne disent rien de la question
const VIDES = new Set(('a au aux avec c ca ce ces cet cette d de des du elle en est et etre faire fait faut il ils j je l la le les leur m ma me mes moi mon n ne nous on ou par pas peut peux plus pour pouvez puis qu que quel quelle quelles quels qui quoi s sa sans se ses si sont sur t ta te tes toi ton tu un une vos votre vous y '
  + 'comment pourquoi quand suis jai jveu jveux veut chui cest jsuis est ce bien tres bonjour bonjou bonsoir salut merci svp stp oui non hello ok alors donc aussi ki sa mwen ka an zot nou tout tous toute avoir ai as avez a ete etait veux voudrais voulez aimerais peut-etre possible doit dois il-y-a ya').split(' '));

// Synonymes et fautes courantes → mot de la FAQ
const SYNONYMES: Record<string, string> = {
  cb: 'carte', visa: 'carte', mastercard: 'carte', liquide: 'payer', cash: 'payer', cheque: 'payer', regler: 'payer', reglement: 'payer',
  tarif: 'prix', tarifs: 'prix', coute: 'cout', coutent: 'cout', payant: 'frais',
  delivery: 'livraison', livre: 'livraison', livrez: 'livraison', livrer: 'livraison', livrent: 'livraison', livres: 'livraison', livreur: 'livraison', amener: 'apporter', ramener: 'apporter', chez: 'domicile',
  tel: 'telephone', portable: 'telephone', whatsapp: 'message', ecrire: 'message', discuter: 'message',
  mdp: 'connexion', password: 'connexion', identifiant: 'connexion', login: 'connexion', creer: 'inscrire',
  kote: 'adresse', lieu: 'adresse', horaire: 'heure', horaires: 'heure', rdv: 'heure',
  pwason: 'poisson', poison: 'poisson', poissons: 'poisson', lanbi: 'lambi', zanmi: 'ami',
  restau: 'restaurant', restaurateur: 'restaurant', poissonnier: 'poissonnerie', poissonniere: 'poissonnerie', resto: 'restaurant', restos: 'restaurant', hotel: 'restaurant', entreprise: 'pro', societe: 'pro',
  rembourse: 'remboursement', annule: 'annuler', decommander: 'annuler', retracter: 'annuler',
  notif: 'notification', notifs: 'notification', previens: 'prevenir', previent: 'prevenir',
  telecharger: 'installer', app: 'appli', iphone: 'installer', android: 'installer', ecran: 'installer',
  guadeloup: 'guadeloupe', gwada: 'guadeloupe', madinina: 'martinique', matnik: 'martinique', sxm: 'saint martin', stbarth: 'saint barth',
};

const motsDe = (t: string) => sansAccents(t).split(' ').map((m) => SYNONYMES[m] ?? m).flatMap((m) => m.split(' ')).filter((m) => m.length > 1 && !VIDES.has(m));

function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let avant = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i]; let mini = i;
    for (let j = 1; j <= b.length; j++) { ligne[j] = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); mini = Math.min(mini, ligne[j]); }
    if (mini > max) return max + 1;
    avant = ligne;
  }
  return avant[b.length];
}

// 1 = même mot, 0 = rien à voir
function ressemblance(a: string, b: string) {
  if (a === b) return 1;
  const n = Math.min(a.length, b.length);
  if (n < 3) return 0;
  let p = 0; while (p < n && a[p] === b[p]) p++;
  if (p === n && n >= 4) return 0.9;                 // pluriel, verbe conjugué : reserve / reservation
  if (p >= 5) return 0.8;                            // reservez / reservation
  if (n >= 4 && distance(a, b, 1) <= 1) return 0.75; // une faute de frappe
  if (n >= 7 && distance(a, b, 2) <= 2) return 0.6;  // deux fautes sur un long mot
  return 0;
}

// Question longue (beaucoup de mots utiles) : si on n'est pas sûr, l'équipe prend le relais
export const estComplexe = (texte: string) => motsDe(texte).length >= 7;

// Mots de chaque réponse (mots-clés + mots de la question), et leur poids : un mot rare compte plus
const INDEX = AIDE.map((r) => ({ r, mots: [...new Set([...r.mots.filter((m) => !m.includes(' ')).flatMap(motsDe), ...motsDe(r.question)])], phrases: r.mots.filter((m) => m.includes(' ')).map(sansAccents) }));
const PRESENCE = new Map<string, number>();
for (const e of INDEX) for (const m of e.mots) PRESENCE.set(m, (PRESENCE.get(m) ?? 0) + 1);
const poids = (m: string) => 1 + Math.log(AIDE.length / (PRESENCE.get(m) ?? AIDE.length));

// Toutes les réponses, de la plus proche à la moins proche
export function classer(texte: string) {
  const t = ' ' + sansAccents(texte) + ' ';
  const mots = [...new Set(motsDe(texte))];
  return INDEX.map(({ r, mots: cles, phrases }) => {
    let score = 0, trouves = 0;
    for (const q of mots) { let mieux = 0; for (const k of cles) mieux = Math.max(mieux, ressemblance(q, k) * poids(k)); score += mieux; if (mieux) trouves++; }
    for (const ph of phrases) if (t.includes(' ' + ph + ' ')) { score += 5; trouves++; }
    return { r, score, couvert: trouves / Math.max(1, mots.length) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
}

const SEUIL_SUR = 1.6, SEUIL_PROCHE = 0.9;

// La réponse si on est sûr, sinon les questions les plus proches à proposer, sinon rien
export function chercher(texte: string): { reponse: Reponse } | { proches: Reponse[] } | null {
  const liste = classer(texte);
  if (!liste.length || liste[0].score < SEUIL_PROCHE) return null;
  const [a, b] = liste;
  if (a.score >= SEUIL_SUR && a.couvert > 0.5 && (!b || a.score >= b.score * 1.35)) return { reponse: a.r };
  return { proches: liste.filter((x) => x.score >= Math.max(SEUIL_PROCHE, a.score * 0.5)).slice(0, 3).map((x) => x.r) };
}

export const PASSER_A_L_EQUIPE = 'Bonne question ! Une personne de l’équipe va vous répondre. Laissez votre e-mail :';
