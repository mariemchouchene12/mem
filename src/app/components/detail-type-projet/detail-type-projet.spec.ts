import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailTypeProjet } from './detail-type-projet';

describe('DetailTypeProjet', () => {
  let component: DetailTypeProjet;
  let fixture: ComponentFixture<DetailTypeProjet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailTypeProjet]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetailTypeProjet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
