import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Cadence } from './cadence';

describe('Cadence', () => {
  let component: Cadence;
  let fixture: ComponentFixture<Cadence>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cadence]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Cadence);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
