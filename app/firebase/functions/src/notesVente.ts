// Notes de vente des achats des professionnels (restaurants, poissonneries…), qui sont « premiers acheteurs ».
// Chaque achat retiré par un pro donne une note de vente : numérotée à la suite (NV-2026-000001, compteur
// par année tiré dans la même transaction), contenu figé dans « notesVente/<numéro> » (jamais modifiable
// depuis l'appli), PDF privé « notes-vente/<numéro>.pdf », lisible par l'acheteur et le pêcheur.
// Elle doit être transmise à l'administration dans les 24 h qui suivent la vente : échéance dans
// « aTransmettreAvant », suivie par l'équipe (« transmise »). Mentions et circuit de transmission à faire
// confirmer par la Direction de la Mer.
import { getStorage } from 'firebase-admin/storage';
import PDFDocument from 'pdfkit';
import { db, FieldValue } from './commun';
import { INFOS_ESPECES, ZONE_CAPTURE } from './especes';
import type { LigneBon } from './formats';
import { ajouterEtape } from './historique';

export const DELAI_NOTE_VENTE_H = 24;

export type DonneesNoteVente = {
  numero: string; bon: string; venduLe: string; aTransmettreAvant: string; lieu: string;
  vendeur: { uid: string; nom: string; numeroMarin: string | null; bateau: string; immatriculation: string | null; port: string };
  acheteur: { uid: string; raison: string; siret: string; numeroAcheteur: string | null };
  lignes: { espece: string; fao: string; scientifique: string; presentation: string; engin: string; kg: number; prixKg: number; total: number }[];
  zone: string; totalKg: number; total: number;
};

const arrondi = (x: number) => Math.round(x * 100) / 100;
const iso = (x: unknown) => (x as { toDate?: () => Date })?.toDate?.()?.toISOString() ?? null;

// Crée la note de vente d'un bon retiré par un pro (une seule fois) ; renvoie son numéro
export async function emettreNoteVente(code: string): Promise<string | null> {
  const ref = db.doc('bons/' + code);
  const numero = await db.runTransaction(async (t) => {
    const b = (await t.get(ref)).data();
    if (!b || !b.pro || b.statut !== 'retire' || b.noteVente || !b.clientId) return null;
    const [etal, prive, dossier, pro] = await Promise.all([
      t.get(db.doc('etals/' + b.etalId)), t.get(db.doc('etals/' + b.etalId + '/prive/infos')),
      t.get(db.doc('etals/' + b.etalId + '/verification/dossier')), t.get(db.doc('pros/' + b.clientId)),
    ]);
    const e = etal.data() ?? {}; const pv = prive.data() ?? {}; const dv = dossier.data() ?? {}; const p = pro.data() ?? {};
    const vente = new Date(iso(b.retireLe) ?? Date.now());
    const annee = vente.getFullYear();
    const compteur = db.doc('compteurs/notes-vente-' + annee);
    const n = ((await t.get(compteur)).data()?.n ?? 0) + 1;
    const num = 'NV-' + annee + '-' + String(n).padStart(6, '0');
    const lignes = (b.lignes as LigneBon[]).filter((l) => l.kg > 0).map((l) => {
      const info = INFOS_ESPECES[l.espece];
      const total = l.format === 'lot' ? arrondi((l.nombre ?? 0) * (l.prixLot ?? 0)) : arrondi(l.kg * (l.prixKg + l.supplementKg));
      return {
        espece: l.espece, fao: info?.fao ?? '', scientifique: info?.scientifique ?? '',
        presentation: l.format === 'portion' ? (l.libelle ?? l.preparation) : l.format === 'lot' ? (l.libelle ?? 'lot') : l.preparation,
        engin: l.engin ?? info?.engin ?? '', kg: l.kg, prixKg: l.kg ? arrondi(total / l.kg) : 0, total,
      };
    });
    const f: DonneesNoteVente = {
      numero: num, bon: code, venduLe: vente.toISOString(),
      aTransmettreAvant: new Date(vente.getTime() + DELAI_NOTE_VENTE_H * 3600_000).toISOString(),
      lieu: pv.lieu ?? 'Port de ' + (e.port ?? ''),
      vendeur: { uid: b.pecheurId, nom: pv.nomLegal ?? e.prenom ?? '', numeroMarin: dv.numeroMarin ?? null, bateau: e.bateau ?? '', immatriculation: pv.immatriculation ?? null, port: e.port ?? '' },
      acheteur: { uid: b.clientId, raison: b.pro.raison, siret: b.pro.siret, numeroAcheteur: p.numeroAcheteur ?? b.pro.numeroAcheteur ?? null },
      lignes, zone: ZONE_CAPTURE,
      totalKg: arrondi(lignes.reduce((s, l) => s + l.kg, 0)), total: arrondi(lignes.reduce((s, l) => s + l.total, 0)),
    };
    t.set(compteur, { n });
    t.create(db.doc('notesVente/' + num), { ...f, proId: b.clientId, pecheurId: b.pecheurId, transmise: false, pdf: false, creeLe: FieldValue.serverTimestamp() });
    t.update(ref, { noteVente: num, ...ajouterEtape(t, code, b, 'note_vente_emise', { uid: null, role: 'systeme' }, { numero: num }) });
    return num;
  });
  if (numero) await archiverNoteVente(numero);
  return numero;
}

// Fabrique le PDF à partir du contenu figé et le range dans le stockage privé (refait si besoin)
export async function archiverNoteVente(numero: string) {
  const ref = db.doc('notesVente/' + numero);
  const x = (await ref.get()).data() as (DonneesNoteVente & { proId: string; pecheurId: string }) | undefined;
  if (!x) return;
  const pdf = await pdfNoteVente(x);
  await getStorage().bucket().file('notes-vente/' + numero + '.pdf').save(pdf, {
    contentType: 'application/pdf', resumable: false,
    metadata: { metadata: { proId: x.proId, pecheurId: x.pecheurId }, cacheControl: 'private, max-age=0' },
  });
  await ref.update({ pdf: true });
}

const euro = (x: number) => x.toFixed(2).replace('.', ',') + ' €';
const kg = (x: number) => String(x).replace('.', ',') + ' kg';
const quand = (s: string) => new Date(s).toLocaleString('fr-FR', { timeZone: 'America/Martinique', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function pdfNoteVente(f: DonneesNoteVente): Promise<Buffer> {
  return new Promise((ok, ko) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: 'Note de vente ' + f.numero, Author: 'Pêche Connect' } });
    const morceaux: Buffer[] = [];
    doc.on('data', (c: Buffer) => morceaux.push(c)); doc.on('end', () => ok(Buffer.concat(morceaux))); doc.on('error', ko);
    doc.fillColor('#12355b').font('Helvetica-Bold').fontSize(20).text('Note de vente ' + f.numero).fillColor('#111111');
    doc.font('Helvetica').fontSize(10).text('Vente du ' + quand(f.venduLe) + ' · ' + f.lieu + ' · commande ' + f.bon);
    doc.font('Helvetica-Bold').text('À transmettre avant le ' + quand(f.aTransmettreAvant));
    doc.moveDown().font('Helvetica-Bold').text('Vendeur (pêcheur professionnel)');
    const v = f.vendeur;
    doc.font('Helvetica').text(v.nom + (v.numeroMarin ? ' · n° de marin ' + v.numeroMarin : '') + ' · navire « ' + v.bateau + ' »' + (v.immatriculation ? ' (' + v.immatriculation + ')' : '') + ' · port de ' + v.port);
    doc.moveDown(0.6).font('Helvetica-Bold').text('Premier acheteur');
    doc.font('Helvetica').text(f.acheteur.raison + ' · SIRET ' + f.acheteur.siret + ' · n° d’enregistrement ' + (f.acheteur.numeroAcheteur ?? '[non renseigné]'));
    doc.moveDown(0.6).font('Helvetica-Bold').text('Zone de capture : ').font('Helvetica').text(f.zone);
    doc.moveDown();
    for (const l of f.lignes) {
      doc.font('Helvetica-Bold').text(l.espece + (l.fao ? ' (' + l.fao + ')' : ''), { continued: true }).font('Helvetica')
        .text(' · ' + (l.scientifique ? l.scientifique + ' · ' : '') + l.presentation.toLowerCase() + ' · ' + l.engin.toLowerCase());
      doc.text(kg(l.kg) + ' × ' + euro(l.prixKg) + '/kg = ' + euro(l.total));
      doc.moveDown(0.4);
    }
    doc.moveDown(0.4).font('Helvetica-Bold').text('Total : ' + kg(f.totalKg) + ' · ' + euro(f.total) + ' TTC');
    doc.moveDown(2).font('Helvetica').fontSize(8).fillColor('#62625d')
      .text('Document généré automatiquement par Pêche Connect à la pesée, conservé 10 ans. Mentions et transmission à faire valider par la Direction de la Mer.');
    doc.end();
  });
}
