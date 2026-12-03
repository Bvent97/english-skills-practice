import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { RecordingStorageService } from '../../core/services/recording-storage.service';
import { FreeSpeech } from './free-speech';

describe('FreeSpeech', () => {
  const recordingStorage = {
    get: () => Promise.resolve(null),
    save: () => Promise.resolve(),
    delete: () => Promise.resolve()
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [FreeSpeech],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: RecordingStorageService, useValue: recordingStorage }
      ]
    }).compileComponents();
  });

  it('loads a visual prompt with preparation and speaking times', async () => {
    const fixture = TestBed.createComponent(FreeSpeech);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/data/free-speech.json').flush({
      schemaVersion: 1,
      contentVersion: 'test',
      items: [{
        id: 'SPEECH-B1-001', level: 'B1', title: 'Resort',
        prompt: 'Describe the scene of a resort.', translation: 'Describe la escena de un resort.',
        image: '/images/free-speech/free-speech-resort.png', imageAlt: 'A resort scene.',
        imageWidth: 1100, imageHeight: 368,
        talkingPoints: ['The location'], modelAnswer: 'The resort is beside the ocean.',
        prepTime: 30, speakingTime: 45
      }]
    });
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const image = page.querySelector('img') as HTMLImageElement;
    expect(page.textContent).toContain('Scene 1 of 1');
    expect(page.textContent).toContain('Describe the scene of a resort.');
    expect(page.textContent).toContain('30 seconds');
    expect(image.getAttribute('src')).toBe('/images/free-speech/free-speech-resort.png');
    expect(page.querySelector('button.primary-button')?.textContent).toContain('Start preparation');
    http.verify();
  });

  it('starts the 45-second recording automatically when preparation reaches zero', async () => {
    const originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
    const originalMediaRecorder = globalThis.MediaRecorder;
    const stream = { getTracks: () => [{ stop: vi.fn() }] } as unknown as MediaStream;

    class FakeMediaRecorder {
      static isTypeSupported(): boolean { return true; }
      state: RecordingState = 'inactive';
      mimeType = 'audio/webm';
      ondataavailable: ((event: BlobEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      onstop: (() => void) | null = null;
      constructor(_stream: MediaStream, _options?: MediaRecorderOptions) {}
      start(): void { this.state = 'recording'; }
      stop(): void { this.state = 'inactive'; this.onstop?.(); }
    }

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(stream) }
    });
    vi.stubGlobal('MediaRecorder', FakeMediaRecorder);

    const fixture = TestBed.createComponent(FreeSpeech);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/data/free-speech.json').flush({
      schemaVersion: 1,
      contentVersion: 'test',
      items: [{
        id: 'SPEECH-B1-001', level: 'B1', title: 'Resort',
        prompt: 'Describe the scene of a resort.', translation: 'Describe la escena de un resort.',
        image: '/images/free-speech/free-speech-resort.png', imageAlt: 'A resort scene.',
        imageWidth: 1100, imageHeight: 368,
        talkingPoints: ['The location'], modelAnswer: 'The resort is beside the ocean.',
        prepTime: 30, speakingTime: 45
      }]
    });
    await fixture.whenStable();
    fixture.detectChanges();

    vi.useFakeTimers();
    try {
      await (fixture.componentInstance as unknown as { startPreparation(): Promise<void> }).startPreparation();
      vi.advanceTimersByTime(30_000);
      fixture.detectChanges();

      const page = fixture.nativeElement as HTMLElement;
      expect(page.textContent).toContain('Recording your description');
      expect(page.textContent).toContain('00:45');
      expect(page.textContent).not.toContain('Stop recording');
    } finally {
      fixture.destroy();
      http.verify();
      if (originalMediaDevices) Object.defineProperty(navigator, 'mediaDevices', originalMediaDevices);
      else delete (navigator as { mediaDevices?: MediaDevices }).mediaDevices;
      vi.stubGlobal('MediaRecorder', originalMediaRecorder);
      vi.useRealTimers();
    }
  });
});
