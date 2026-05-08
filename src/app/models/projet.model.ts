import { Client } from './client.model';
import { Phase } from './phase.model';

export interface TypeProjet {
  idTypeProjet: number;
  libelle: string;
}

export interface Projet {
  idProjet: number;
  nomProjet: string;
  description: string;
  dateCreation: string;
  statut: 'PROSPECT' | 'VALIDER' | 'REALISER';
  reference: string;
  client: Client;
  typeProjet: TypeProjet;
  phases: Phase[];
}

export interface ProjetRequest {
  nomProjet: string;
  description: string;
  statut: 'PROSPECT' | 'VALIDER' | 'REALISER';
  idTypeProjet: number;

  nomClient: string;
  prenomClient: string;
  adresseClient: string;
  emailClient: string;
  telephoneClient: string;
}
export interface ProjetListDto {
  idProjet: number;
  reference: string;
  nomProjet: string;
  description: string;
  statut: string;
  dateCreation: string;
  typeProjetLibelle: string | null;
  clientNom: string | null;
  clientPrenom: string | null;
  clientEmail: string | null;
}

