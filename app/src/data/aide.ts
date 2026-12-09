// Petit assistant d'aide (sans IA) : questions fréquentes et réponses courtes.
// Le visiteur touche une question ou écrit la sienne : on cherche la réponse la plus proche par mots-clés.
import { euro, FRAIS_SERVICE, MARGE_EMPREINTE } from '../format';
import { REGLES_ANNULATION } from '../annulation';
import { SOCIETE } from '../societe';

// Nom du personnage (provisoire, à choisir par l'équipe)
export const NOM_ASSISTANT = 'Tonton Mano';

export type Reponse = { id: string; question: string; reponse: string; mots: string[]; lien?: { titre: string; vers: string } };

export const AIDE: Reponse[] = [
  { id: 'principe', question: 'Comment ça marche ?', mots: ['marche', 'fonctionne', 'principe', 'application', 'appli', 'pêche connect', 'peche connect'],
    reponse: 'Les pêcheurs publient leur pêche du jour. Vous réservez en ligne, vous payez, puis vous récupérez votre poisson au port. Réservez. Payez. Récupérez.' },
  { id: 'compte', question: 'Faut-il un compte ?', mots: ['compte', 'inscrire', 'inscription', 'connecter', 'connexion', 'google', 'email', 'mail'],
    reponse: 'Pas pour regarder les étals. Le compte sert seulement à réserver : connexion avec Google ou un lien par e-mail, sans mot de passe.', lien: { titre: 'Se connecter', vers: '/connexion' } },
  { id: 'reserver', question: 'Comment réserver ?', mots: ['reserver', 'reservation', 'commander', 'commande', 'acheter', 'panier', 'ajouter'],
    reponse: 'Ouvrez l’étal d’un pêcheur, touchez « Ajouter » sur le poisson voulu, puis « Voir mon panier ». Choisissez le créneau et payez : votre bon de retrait arrive tout de suite.' },
  { id: 'payer', question: 'Comment je paie ?', mots: ['payer', 'paiement', 'carte', 'bancaire', 'apple pay', 'prix', 'debit', 'debite', 'bloque', 'montant', 'cher'],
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
  { id: 'donnees', question: 'Mes données', mots: ['donnees', 'rgpd', 'supprimer', 'confidentialite', 'vie privee', 'cookie', 'cookies', 'localisation'],
    reponse: 'Pas de cookie publicitaire, votre position ne quitte pas le téléphone. Vous pouvez télécharger ou supprimer vos données dans Mon compte.', lien: { titre: 'Confidentialité', vers: '/legal/confidentialite' } },
];

export const QUESTIONS_DEPART = ['principe', 'reserver', 'payer', 'retrait', 'livraison', 'pecheur'];

const sansAccents = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// La réponse la plus proche de ce que le visiteur a écrit (null si rien ne correspond)
export function chercher(texte: string): Reponse | null {
  const t = ' ' + sansAccents(texte) + ' ';
  let meilleure: Reponse | null = null, score = 0;
  for (const r of AIDE) {
    let s = 0;
    for (const m of r.mots) if (t.includes(' ' + m + ' ') || (m.length > 4 && t.includes(m))) s += m.includes(' ') ? 2 : 1;
    if (s > score) { score = s; meilleure = r; }
  }
  return meilleure;
}

export const PAS_TROUVE = 'Je n’ai pas la réponse à ça. Écrivez à l’équipe : ' + SOCIETE.contact + ', on vous répond vite.';
