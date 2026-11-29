export type Medicine = { id: string; name: string; ingredient: string; category: string; description: string; dosage: string; effects: string; color: string };

export const medicines: Medicine[] = [
  { id: 'para', name: 'Paracétamol', ingredient: 'Paracétamol', category: 'Douleur & fièvre', description: 'Soulage les douleurs légères à modérées et la fièvre.', dosage: '500 mg', effects: 'Nausées, réactions allergiques rares. Un surdosage peut gravement abîmer le foie.', color: '#E0F2FE' },
  { id: 'ibu', name: 'Ibuprofène', ingredient: 'Ibuprofène', category: 'Anti-inflammatoire', description: 'Aide à soulager douleur, fièvre et inflammation.', dosage: '200 mg', effects: 'Brûlures d’estomac, nausées. Éviter notamment en cas d’ulcère ou de grossesse.', color: '#FEF3C7' },
  { id: 'eff', name: 'Efferalgan', ingredient: 'Paracétamol', category: 'Douleur & fièvre', description: 'Comprimé effervescent contre les douleurs et la fièvre.', dosage: '500 mg', effects: 'Contient du sodium selon la présentation. Vérifier la composition de la boîte.', color: '#DCFCE7' },
  { id: 'smecta', name: 'Smecta', ingredient: 'Diosmectite', category: 'Digestion', description: 'Traitement symptomatique de certaines diarrhées.', dosage: '3 g', effects: 'Constipation possible. La réhydratation reste essentielle.', color: '#F3E8FF' },
  { id: 'spasfon', name: 'Spasfon', ingredient: 'Phloroglucinol', category: 'Digestion', description: 'Antispasmodique utilisé contre certaines douleurs.', dosage: '80 mg', effects: 'Réactions allergiques rares.', color: '#FFE4E6' },
  { id: 'ceti', name: 'Cétirizine', ingredient: 'Cétirizine', category: 'Allergie', description: 'Soulage certains symptômes de la rhinite allergique et de l’urticaire.', dosage: '10 mg', effects: 'Somnolence, fatigue, bouche sèche.', color: '#CCFBF1' },
];

export const plans = [
  { name: 'Free', price: '0 FCFA', detail: 'Catalogue et conseils essentiels', color: '#64748B' },
  { name: 'Silver', price: '1 500 FCFA / mois', detail: 'Historique et rappels', color: '#94A3B8' },
  { name: 'Gold', price: '3 500 FCFA / mois', detail: 'Suivi personnalisé et famille', color: '#D97706' },
  { name: 'Diamond', price: '6 000 FCFA / mois', detail: 'Accompagnement prioritaire', color: '#0D9488' },
];

export const patients = [
  { name: 'Amina D.', detail: 'Suivi · dernière activité aujourd’hui', initials: 'AD' },
  { name: 'Paul N.', detail: 'Suivi · dernière activité hier', initials: 'PN' },
  { name: 'Clarisse M.', detail: 'Suivi · dernière activité il y a 3 jours', initials: 'CM' },
];

export const pendingProfessionals = [
  { name: 'Dr. Mireille Tchoumi', specialty: 'Pharmacienne · Yaoundé', initials: 'MT' },
  { name: 'Jean-Paul Ngan', specialty: 'Médecin généraliste · Douala', initials: 'JN' },
];
