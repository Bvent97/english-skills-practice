import { NgOptimizedImage } from '@angular/common';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FreeSpeechPrompt } from '../../core/models/practice.model';
import { QuestionService } from '../../core/services/question.service';
import { RecordingStorageService } from '../../core/services/recording-storage.service';
import { StorageService } from '../../core/services/storage.service';

type SpeechPhase = 'ready' | 'preparing' | 'recording' | 'review' | 'result';
type RatingKey = 'clarity' | 'fluency' | 'vocabulary' | 'grammar' | 'organization';
type Ratings = Record<RatingKey, number>;

const EMPTY_RATINGS: Ratings = { clarity: 0, fluency: 0, vocabulary: 0, grammar: 0, organization: 0 };

@Component({
  selector: 'app-free-speech',
  imports: [RouterLink, NgOptimizedImage],
  templateUrl: './free-speech.html',
  styleUrl: './free-speech.scss'
})
export class FreeSpeech implements OnDestroy {
  private readonly questionService = inject(QuestionService);
  private readonly recordingStorage = inject(RecordingStorageService);
  private readonly storage = inject(StorageService);

  protected readonly criteria: ReadonlyArray<{ key: RatingKey; label: string; hint: string }> = [
    { key: 'clarity', label: 'Clarity', hint: 'Your ideas and pronunciation were easy to understand.' },
    { key: 'fluency', label: 'Fluency', hint: 'You maintained a natural pace without long pauses.' },
    { key: 'vocabulary', label: 'Vocabulary', hint: 'You used useful and varied words for the scene.' },
    { key: 'grammar', label: 'Grammar', hint: 'Your sentences were complete and mostly accurate.' },
    { key: 'organization', label: 'Organization', hint: 'Your description had a clear beginning, middle, and ending.' }
  ];
  protected readonly ratingOptions = [1, 2, 3, 4, 5] as const;
  protected readonly prompts = signal<FreeSpeechPrompt[]>([]);
  protected readonly index = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly restoring = signal(false);
  protected readonly phase = signal<SpeechPhase>('ready');
  protected readonly secondsLeft = signal(30);
  protected readonly recordedUrl = signal<string | null>(null);
  protected readonly permissionError = signal<string | null>(null);
  protected readonly storageNotice = signal<string | null>(null);
  protected readonly imageMissing = signal(false);
  protected readonly ratings = signal<Ratings>({ ...EMPTY_RATINGS });
  protected readonly sessionScores = signal<number[]>([]);
  protected readonly current = computed(() => this.prompts()[this.index()]);
  protected readonly progress = computed(() => this.prompts().length ? ((this.index() + 1) / this.prompts().length) * 100 : 0);
  protected readonly progressPercent = computed(() => Math.round(this.progress()));
  protected readonly timerLabel = computed(() => {
    const minutes = Math.floor(this.secondsLeft() / 60);
    const seconds = this.secondsLeft() % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  });
  protected readonly allRated = computed(() => this.criteria.every(criterion => this.ratings()[criterion.key] > 0));
  protected readonly currentScore = computed(() => {
    const values = Object.values(this.ratings());
    return Math.round(values.reduce((sum, value) => sum + value, 0) / (values.length * 5) * 100);
  });
  protected readonly finalScore = computed(() => {
    const values = this.sessionScores();
    return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
  });

  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private timerId: number | null = null;
  private objectUrl: string | null = null;
  private restoreToken = 0;
  private destroyed = false;
  private resultSaved = false;

  constructor() {
    this.questionService.getFreeSpeechPrompts().subscribe({
      next: prompts => {
        this.prompts.set(prompts);
        this.loading.set(false);
        void this.restoreRecording();
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      }
    });
  }

  protected async startPreparation(): Promise<void> {
    const prompt = this.current();
    if (!prompt) return;
    this.permissionError.set(null);
    this.storageNotice.set(null);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      this.permissionError.set('Audio recording is not supported in this browser. Use a current version of Chrome or Edge.');
      return;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (this.destroyed) {
        this.stopTracks();
        return;
      }

      this.chunks = [];
      this.recorder = this.createRecorder(this.stream);
      this.recorder.ondataavailable = event => {
        if (event.data.size) this.chunks.push(event.data);
      };
      this.recorder.onerror = () => this.handleRecordingError();
      this.recorder.onstop = () => { void this.finalizeRecording(); };
      this.phase.set('preparing');
      this.startCountdown(prompt.prepTime, () => this.beginRecording());
    } catch (error) {
      this.stopTracks();
      this.permissionError.set(this.getPermissionMessage(error));
      this.phase.set('ready');
    }
  }

  private beginRecording(): void {
    const prompt = this.current();
    if (!prompt || !this.recorder || this.recorder.state !== 'inactive') {
      this.handleRecordingError();
      return;
    }

    this.phase.set('recording');
    this.recorder.start();
    this.startCountdown(prompt.speakingTime, () => this.stopRecording());
  }

  private stopRecording(): void {
    this.clearTimer();
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
  }

  protected setRating(key: RatingKey, value: number): void {
    this.ratings.update(ratings => ({ ...ratings, [key]: value }));
  }

  protected async deleteRecording(): Promise<void> {
    const prompt = this.current();
    if (!prompt) return;

    try {
      await this.recordingStorage.delete(prompt.id);
      this.storageNotice.set(null);
    } catch {
      this.storageNotice.set('The saved copy could not be removed, but you can make a new recording now.');
    }

    this.revokeObjectUrl();
    this.recordedUrl.set(null);
    this.ratings.set({ ...EMPTY_RATINGS });
    this.phase.set('ready');
  }

  protected next(): void {
    if (!this.allRated()) return;

    const updatedScores = [...this.sessionScores(), this.currentScore()];
    this.sessionScores.set(updatedScores);

    if (this.index() < this.prompts().length - 1) {
      this.index.update(value => value + 1);
      this.resetPromptState();
      void this.restoreRecording();
      return;
    }

    this.revokeObjectUrl();
    this.phase.set('result');
    this.saveResult();
  }

  protected restart(): void {
    this.clearTimer();
    this.stopTracks();
    this.index.set(0);
    this.sessionScores.set([]);
    this.resultSaved = false;
    this.resetPromptState();
    void this.restoreRecording();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.clearTimer();
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.onstop = null;
      this.recorder.stop();
    }
    this.stopTracks();
    this.revokeObjectUrl();
  }

  private startCountdown(duration: number, onComplete: () => void): void {
    this.clearTimer();
    this.secondsLeft.set(duration);
    this.timerId = window.setInterval(() => {
      if (this.secondsLeft() <= 1) {
        this.secondsLeft.set(0);
        this.clearTimer();
        onComplete();
        return;
      }
      this.secondsLeft.update(value => value - 1);
    }, 1000);
  }

  private createRecorder(stream: MediaStream): MediaRecorder {
    const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(type => MediaRecorder.isTypeSupported(type));
    return mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  }

  private async finalizeRecording(): Promise<void> {
    this.clearTimer();
    this.stopTracks();
    if (this.destroyed) return;

    const prompt = this.current();
    const mimeType = this.recorder?.mimeType || this.chunks[0]?.type || 'audio/webm';
    const blob = new Blob(this.chunks, { type: mimeType });
    this.recorder = null;
    this.chunks = [];

    if (!prompt || !blob.size) {
      this.phase.set('ready');
      this.permissionError.set('No audio was captured. Check the microphone and try again.');
      return;
    }

    this.setRecordedBlob(blob);
    this.phase.set('review');
    this.storageNotice.set('Saving this recording on your device…');

    try {
      await this.recordingStorage.save(prompt.id, blob);
      if (!this.destroyed) this.storageNotice.set('Saved only on this device.');
    } catch {
      if (!this.destroyed) this.storageNotice.set('You can review this recording now, but it could not be saved after a reload.');
    }
  }

  private async restoreRecording(): Promise<void> {
    const prompt = this.current();
    if (!prompt) return;

    const token = ++this.restoreToken;
    this.restoring.set(true);
    try {
      const blob = await this.recordingStorage.get(prompt.id);
      if (this.destroyed || token !== this.restoreToken) return;

      if (blob) {
        this.setRecordedBlob(blob);
        this.phase.set('review');
        this.storageNotice.set('Saved only on this device.');
      } else {
        this.phase.set('ready');
      }
    } catch {
      if (!this.destroyed && token === this.restoreToken) {
        this.phase.set('ready');
        this.storageNotice.set('Local recording storage is unavailable. New recordings will work for this session only.');
      }
    } finally {
      if (!this.destroyed && token === this.restoreToken) this.restoring.set(false);
    }
  }

  private setRecordedBlob(blob: Blob): void {
    this.revokeObjectUrl();
    this.objectUrl = URL.createObjectURL(blob);
    this.recordedUrl.set(this.objectUrl);
  }

  private resetPromptState(): void {
    this.restoreToken += 1;
    this.revokeObjectUrl();
    this.recordedUrl.set(null);
    this.permissionError.set(null);
    this.storageNotice.set(null);
    this.imageMissing.set(false);
    this.ratings.set({ ...EMPTY_RATINGS });
    this.phase.set('ready');
  }

  private saveResult(): void {
    if (this.resultSaved) return;
    this.storage.addResult({
      id: crypto.randomUUID(),
      module: 'free-speech',
      level: this.storage.selectedLevel(),
      correct: this.finalScore(),
      total: 100,
      percentage: this.finalScore(),
      completedAt: new Date().toISOString()
    });
    this.resultSaved = true;
  }

  private revokeObjectUrl(): void {
    if (!this.objectUrl) return;
    URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
  }

  private handleRecordingError(): void {
    this.clearTimer();
    this.stopTracks();
    this.recorder = null;
    this.phase.set('ready');
    this.permissionError.set('The recording stopped unexpectedly. Check the microphone and try again.');
  }

  private stopTracks(): void {
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }

  private clearTimer(): void {
    if (this.timerId === null) return;
    window.clearInterval(this.timerId);
    this.timerId = null;
  }

  private getPermissionMessage(error: unknown): string {
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError' || error.name === 'SecurityError') return 'Microphone access was blocked. Allow it in the browser settings and try again.';
      if (error.name === 'NotFoundError') return 'No microphone was found on this device.';
      if (error.name === 'NotReadableError') return 'The microphone is being used by another application.';
    }
    return 'The microphone could not be started. Check the browser permission and try again.';
  }
}
