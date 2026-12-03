import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RecordingStorageService } from '../../core/services/recording-storage.service';
import { ListenRepeat } from './listen-repeat';

describe('ListenRepeat', () => {
  const recordingStorage = {
    get: () => Promise.resolve(null),
    save: () => Promise.resolve(),
    delete: () => Promise.resolve()
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListenRepeat],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RecordingStorageService, useValue: recordingStorage }
      ]
    }).compileComponents();
  });

  it('keeps the transcript hidden and unlocks recording after the audio ends', async () => {
    const fixture = TestBed.createComponent(ListenRepeat);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/data/repeat.json').flush({
      schemaVersion: 1,
      contentVersion: 'test',
      items: [{
        id: 'REPEAT-B1-001',
        level: 'B1',
        sentence: 'Clear communication builds trust.',
        audio: '/audio/repeat/repeat-001.mp3',
        recordingTime: 15
      }]
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const recordButton = page.querySelector('button.primary-button') as HTMLButtonElement;
    expect(page.textContent).toContain('Sentence 1 of 1');
    expect(page.textContent).not.toContain('Clear communication builds trust.');
    expect(recordButton.disabled).toBe(true);

    page.querySelector('audio')?.dispatchEvent(new Event('ended'));
    fixture.detectChanges();
    expect(recordButton.disabled).toBe(false);
    http.verify();
  });
});
