import { TestBed } from '@angular/core/testing';

import { ScorePdfMappingService } from './score-pdf-mapping.service';

describe('ScorePdfMappingService', () => {
  let service: ScorePdfMappingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ScorePdfMappingService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
