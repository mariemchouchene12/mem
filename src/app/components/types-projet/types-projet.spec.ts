import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TypesProjet } from './types-projet';

describe('TypesProjet', () => {
  let component: TypesProjet;
  let fixture: ComponentFixture<TypesProjet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TypesProjet]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TypesProjet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
