export interface Phase {
  idPhase: number;
  nomPhase: string;
}

export interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
}

export interface Tache {
  idTache?: number;
  titre: string;
  description: string;
  phase?: Phase;
  user?: User;
    statut?: 'A_FAIRE' | 'EN_COURS' | 'TERMINEE';

}