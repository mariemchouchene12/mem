import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentVersion } from './document-version';

describe('DocumentVersion', () => {
  let component: DocumentVersion;
  let fixture: ComponentFixture<DocumentVersion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DocumentVersion]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DocumentVersion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
