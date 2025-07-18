import { TestBed } from '@angular/core/testing';

import { ContentFinderService } from './content-finder.service';

describe('ContentFinderService', () => {
  let service: ContentFinderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ContentFinderService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
