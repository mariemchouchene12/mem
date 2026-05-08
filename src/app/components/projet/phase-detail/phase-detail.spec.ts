import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PhaseDetail } from './phase-detail';

describe('PhaseDetail', () => {
  let component: PhaseDetail;
  let fixture: ComponentFixture<PhaseDetail>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PhaseDetail]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PhaseDetail);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
