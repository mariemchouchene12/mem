export interface Phase {
  idPhase: number;
  nomPhase: string;
  ordre: number;
  groupe: number;
  statut: 'non_commencee' | 'en_cours' | 'terminee';
  documentsModele?: { id: number; nomDocument: string }[];
}
