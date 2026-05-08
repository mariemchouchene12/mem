export interface DocumentVersionModel {
  idVersion: number;
  numeroVersion: number;
  statut: 'REFUSE' | 'VALIDE' | 'ARCHIVE';
  dateUpload: string;
  uploader: string;
  fileName: string;
  nomFichierOriginal: string;
  filePath: string;
  commentaireChangement: string;
  dateValidation?: string;
  valideePar?: string;
}