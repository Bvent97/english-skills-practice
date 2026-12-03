import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RecordingStorageService } from '../../core/services/recording-storage.service';
import { ReadingAloud } from './reading-aloud';

describe('ReadingAloud', () => {
  const recordingStorage = {
    get: () => Promise.resolve(null),
    save: () => Promise.resolve(),
    delete: () => Promise.resolve()
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReadingAloud],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RecordingStorageService, useValue: recordingStorage }
      ]
    }).compileComponents();
  });

  it('loads the reading bank and starts with the reference audio hidden', async () => {
    const fixture = TestBed.createComponent(ReadingAloud);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/data/reading.json').flush({
      schemaVersion: 1,
      contentVersion: 'test',
      items: [{
        id: 'READ-B1-001',
        level: 'B1',
        sentence: 'Clear communication builds trust.',
        translation: 'La comunicación clara genera confianza.',
        audio: '/audio/reading/reading-001.mp3',
        recordingTime: 15
      }]
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('Sentence 1 of 1');
    expect(page.textContent).toContain('Clear communication builds trust.');
    expect(page.textContent).toContain('Start recording');
    expect(page.querySelector('audio')).toBeNull();
    http.verify();
  });
});
