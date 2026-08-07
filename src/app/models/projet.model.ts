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
   dateFin: string | null; 
  reference: string;
  client: Client;
  typeProjet: TypeProjet;
  phases: Phase[];
  numeroCadence: string;
  
}

export interface ProjetRequest {
  nomProjet: string;
  description: string;
  statut: 'PROSPECT' | 'VALIDER' | 'REALISER';
  idTypeProjet: number;
 dateFin: string | null; 
  nomClient: string;
 
  adresseClient: string;
  emailClient: string;
  telephoneClient: string;
  numeroCadence: string;
}
export interface ProjetListDto {
  idProjet: number;
  reference: string;
  nomProjet: string;
  description: string;
  statut: string;
  dateCreation: string;
  dateFin : string ;
  typeProjetLibelle: string | null;
  clientNom: string | null;
  clientPrenom: string | null;
  clientEmail: string | null;
}

