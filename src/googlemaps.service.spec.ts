import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import {
  CLOCK, GooglemapsService, Park, RESULT_CACHE_MS, SEARCH_LIMIT, SEARCH_WINDOW_MS, THROTTLE_MESSAGE,
  isValidZip
} from './googlemaps.service';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
const PLACES_URL = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';

const geocodeOk = {
  status: 'OK',
  results: [{ geometry: { location: { lat: 38.55, lng: -90.3 } } }]
};

describe('isValidZip', () => {
  it('accepts exactly five digits', () => {
    expect(isValidZip('63109')).toBe(true);
  });

  it('rejects letters, wrong lengths and URL fragments', () => {
    ['abcde', '1234', '123456', '', '12345&foo=bar', ' 63109'].forEach(zip =>
      expect(isValidZip(zip)).toBe(false, zip)
    );
  });
});

describe('GooglemapsService', () => {
  let service: GooglemapsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(GooglemapsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('rejects an invalid ZIP without making a request', () => {
    let error: string;
    service.search('abcde').subscribe(fail, e => error = e);

    expect(error).toBe('Please enter a valid 5-digit ZIP code.');
    httpMock.expectNone(() => true);
  });

  it('sends the ZIP as encoded params restricted to the US', () => {
    service.search('63109').subscribe();

    const req = httpMock.expectOne(r => r.url === GEOCODE_URL);
    expect(req.request.params.get('address')).toBe('63109');
    expect(req.request.params.get('components')).toBe('postal_code:63109|country:US');
    req.flush(geocodeOk);
    httpMock.expectOne(r => r.url === PLACES_URL).flush({ status: 'ZERO_RESULTS', results: [] });
  });

  it('returns parks near the geocoded location', () => {
    const parks: Park[] = [{ name: 'Francis Park' }, { name: 'Willmore Park' }];
    let result: Park[];
    service.search('63109').subscribe(p => result = p);

    httpMock.expectOne(r => r.url === GEOCODE_URL).flush(geocodeOk);
    const req = httpMock.expectOne(r => r.url === PLACES_URL);
    expect(req.request.params.get('location')).toBe('38.55,-90.3');
    expect(req.request.params.get('type')).toBe('park');
    req.flush({ status: 'OK', results: parks });

    expect(result).toEqual(parks);
  });

  it('returns an empty list when no parks are nearby', () => {
    let result: Park[];
    service.search('63109').subscribe(p => result = p);

    httpMock.expectOne(r => r.url === GEOCODE_URL).flush(geocodeOk);
    httpMock.expectOne(r => r.url === PLACES_URL).flush({ status: 'ZERO_RESULTS', results: [] });

    expect(result).toEqual([]);
  });

  it('reports a ZIP that geocodes to nothing', () => {
    let error: string;
    service.search('00000').subscribe(fail, e => error = e);

    httpMock.expectOne(r => r.url === GEOCODE_URL).flush({ status: 'ZERO_RESULTS', results: [] });
    httpMock.expectNone(r => r.url === PLACES_URL);

    expect(error).toContain(`couldn't find ZIP code 00000`);
  });

  it('reports a denied request as a friendly message', () => {
    let error: string;
    service.search('63109').subscribe(fail, e => error = e);

    httpMock.expectOne(r => r.url === GEOCODE_URL).flush({ status: 'REQUEST_DENIED', results: [] });

    expect(error).toBe('The park search service is unavailable (request denied).');
  });

  it('reports a Places failure as a friendly message', () => {
    let error: string;
    service.search('63109').subscribe(fail, e => error = e);

    httpMock.expectOne(r => r.url === GEOCODE_URL).flush(geocodeOk);
    httpMock.expectOne(r => r.url === PLACES_URL).flush({ status: 'OVER_QUERY_LIMIT', results: [] });

    expect(error).toContain('busy');
  });

  it('reports a network failure', () => {
    let error: string;
    service.search('63109').subscribe(fail, e => error = e);

    httpMock.expectOne(r => r.url === GEOCODE_URL).error(new ErrorEvent('Network error'));

    expect(error).toContain('Network error');
  });

  it('reports an HTTP server error', () => {
    let error: string;
    service.search('63109').subscribe(fail, e => error = e);

    httpMock.expectOne(r => r.url === GEOCODE_URL)
      .flush('oops', { status: 500, statusText: 'Server Error' });

    expect(error).toContain('(500)');
  });
});

describe('GooglemapsService caching and throttling', () => {
  const parks: Park[] = [{ name: 'Francis Park' }];
  let service: GooglemapsService;
  let httpMock: HttpTestingController;
  let now: number;

  beforeEach(() => {
    now = 1000000;
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [{ provide: CLOCK, useValue: () => now }]
    });
    service = TestBed.inject(GooglemapsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function searchAndFlush(zip: string) {
    service.search(zip).subscribe();
    httpMock.expectOne(r => r.url === GEOCODE_URL).flush(geocodeOk);
    httpMock.expectOne(r => r.url === PLACES_URL).flush({ status: 'OK', results: parks });
  }

  it('serves a repeat search from the result cache with no requests', () => {
    searchAndFlush('63109');

    let result: Park[];
    service.search('63109').subscribe(p => result = p);

    httpMock.expectNone(() => true);
    expect(result).toEqual(parks);
  });

  it('only calls Places once the result cache expires', () => {
    searchAndFlush('63109');
    now += RESULT_CACHE_MS;

    let result: Park[];
    service.search('63109').subscribe(p => result = p);

    httpMock.expectNone(r => r.url === GEOCODE_URL);
    httpMock.expectOne(r => r.url === PLACES_URL).flush({ status: 'OK', results: parks });
    expect(result).toEqual(parks);
  });

  it('does not cache failed searches', () => {
    service.search('63109').subscribe(fail, () => {});
    httpMock.expectOne(r => r.url === GEOCODE_URL).flush({ status: 'REQUEST_DENIED', results: [] });

    searchAndFlush('63109');
  });

  it('rejects the search after the limit with no requests', () => {
    for (let i = 0; i < SEARCH_LIMIT; i++) {
      searchAndFlush(String(10000 + i));
    }

    let error: string;
    service.search('63109').subscribe(fail, e => error = e);

    expect(error).toBe(THROTTLE_MESSAGE);
    httpMock.expectNone(() => true);
  });

  it('allows searches again once the window passes', () => {
    for (let i = 0; i < SEARCH_LIMIT; i++) {
      searchAndFlush(String(10000 + i));
    }
    now += SEARCH_WINDOW_MS;

    searchAndFlush('63109');
  });

  it('does not count cache hits toward the limit', () => {
    searchAndFlush('63109');
    for (let i = 0; i < SEARCH_LIMIT; i++) {
      service.search('63109').subscribe();
    }

    searchAndFlush('10000');
  });

  it('rejects an invalid ZIP before the throttle counts it', () => {
    for (let i = 0; i < SEARCH_LIMIT; i++) {
      service.search('abcde').subscribe(fail, () => {});
    }

    searchAndFlush('63109');
  });
});
