export interface DocumentModel {
  idDocument: number;
  nomDocument: string;
  reference: string;
  dateDepot: string;
  deposerPar: string;
  path: string;

  type:
    | 'PDF'
    | 'WORD'
    | 'EXCEL'
    | 'DXF'
    | 'CAD'
    | 'SCP2D'
    | 'COUPE'
    | 'IMAGE'
    | 'TAP';

  statut:
    | 'REFUSE'
    | 'VALIDE'
    | 'ARCHIVE';
    derniereVersion?: number | null;
  statutDerniereVersion?: string | null;
  dateUploadDerniereVersion?: string | null;
  uploaderDerniereVersion?: string | null;
}

export interface DocumentModeleDTO {
  id: number;
  nom: string;
  documents: DocumentModel[];
}