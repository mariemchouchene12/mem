import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListeTypesProjet } from './liste-types-projet';

describe('ListeTypesProjet', () => {
  let component: ListeTypesProjet;
  let fixture: ComponentFixture<ListeTypesProjet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListeTypesProjet]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListeTypesProjet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
