import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule } from '@angular/forms';
import { CadenceResult, CadenceService } from '../../services/cadence-service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-cadence',
  imports: [CommonModule, FormsModule , ReactiveFormsModule],
  templateUrl: './cadence.html',
  styleUrl: './cadence.css',
})
export class Cadence {
 
  @Input() defaultTable = 'DEVIS';
  @Input() defaultField = '';
  @Input() defaultValue = '';

  form!: FormGroup;
  result: CadenceResult | null = null;

  connected = false;
  localSearch = '';
  sortCol = '';
  sortAsc = true;

  page = 0;
  readonly pageSize = 20;

  knownTables = [
    'DEVIS',
    'CLIENT',
    'ARTICLE',
'FAMILLE_CLIENT',
'SAISIE_VENTE_FACTURE',
    'COMMANDE',
    'FACTURE',
    'BON_DE_LIVRAISON',
    'FOURNISSEUR'
  ];

  constructor(
    private fb: FormBuilder,
    private cadenceService: CadenceService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      table: [this.knownTables.includes(this.defaultTable) ? this.defaultTable : '__custom__'],
      customTable: [this.knownTables.includes(this.defaultTable) ? '' : this.defaultTable],
      filterField: [this.defaultField],
      filterOp: ['='],
      filterValue: [this.defaultValue],
      limit: [50]
    });

    this.cadenceService.checkStatus().subscribe(s => {
      this.connected = s.connected;
      this.cd.detectChanges();
    });

    if (this.defaultTable) {
      this.load();
    }
  }

  private readonly tableKeyField: Record<string, string> = {
  ARTICLE: 'CODE',
  CLIENT: 'CODE',
  FOURNISSEUR: 'CODE',
  FAMILLE_CLIENT: 'CODE',
  
};

getDefaultField(table: string): string {
  return this.tableKeyField[table] ?? 'REF_MANUELLE';
}
  
  get activeTable(): string {
    const t = this.form.value.table;
    return t === '__custom__'
      ? (this.form.value.customTable || 'DEVIS')
      : t;
  }

  get hasFilter(): boolean {
    const f = this.form.value;
    return !!(f.filterField && f.filterValue);
  }
  

  get columns(): string[] {
    if (!this.result?.data?.length) return [];
    return Object.keys(this.result.data[0]);
  }

  get numericColumns(): string[] {
    if (!this.result?.data?.length) return [];
    return this.columns.filter(col =>
      this.result!.data.some(row =>
        row[col] !== null &&
        row[col] !== '' &&
        !isNaN(parseFloat(row[col]))
      )
    );
  }

  get sortedRows(): Record<string, any>[] {
    const data = [...(this.result?.data || [])];

    if (!this.sortCol) return data;

    return data.sort((a, b) => {
      const va = a[this.sortCol];
      const vb = b[this.sortCol];

      const na = parseFloat(va);
      const nb = parseFloat(vb);

      if (!isNaN(na) && !isNaN(nb)) {
        return this.sortAsc ? na - nb : nb - na;
      }

      return this.sortAsc
        ? String(va ?? '').localeCompare(String(vb ?? ''))
        : String(vb ?? '').localeCompare(String(va ?? ''));
    });
  }

  get filteredRows(): Record<string, any>[] {
    const q = this.localSearch.toLowerCase().trim();

    if (!q) return this.sortedRows;

    return this.sortedRows.filter(row =>
      Object.values(row).some(v =>
        String(v ?? '').toLowerCase().includes(q)
      )
    );
  }

  get pagedRows(): Record<string, any>[] {
    const start = this.page * this.pageSize;
    return this.filteredRows.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredRows.length / this.pageSize));
  }

  load(): void {
    this.page = 0;
    this.localSearch = '';

    const f = this.form.value;
    const table = this.activeTable;
    const limit = Math.max(1, Math.min(500, f.limit || 50));

    const obs$ = this.hasFilter
      ? this.cadenceService.filterTable(
          table,
          f.filterField,
          f.filterValue,
          f.filterOp,
          limit
        )
      : this.cadenceService.getTable(table, limit);

    obs$.subscribe({
      next: (res) => {
        this.result = res;
        this.connected = res.connected;

        
        this.cd.detectChanges();
      },
      error: () => {
        this.result = null;
        this.cd.detectChanges();
      }
    });
    
  }
  onTableChange(): void {
  const table = this.activeTable;
  this.form.patchValue({ filterField: this.getDefaultField(table) });
}

  

  sortBy(col: string): void {
    if (this.sortCol === col) {
      this.sortAsc = !this.sortAsc;
    } else {
      this.sortCol = col;
      this.sortAsc = true;
    }
    this.page = 0;
  }

  // ───────────────────────────────
  // SUM
  // ───────────────────────────────

  sumColumn(col: string): number {
    return (this.result?.data || [])
      .reduce((acc, row) => acc + (parseFloat(row[col]) || 0), 0);
  }

  // ───────────────────────────────
  // HELPERS
  // ───────────────────────────────

  isNumeric(val: any): boolean {
    return val !== null && val !== '' && !isNaN(parseFloat(val));
  }

  prevPage(): void {
    if (this.page > 0) this.page--;
  }

  nextPage(): void {
    if (this.page < this.totalPages - 1) this.page++;
  }
}
