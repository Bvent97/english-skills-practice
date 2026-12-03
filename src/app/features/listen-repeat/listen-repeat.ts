import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RepeatExercise } from '../../core/models/practice.model';
import { QuestionService } from '../../core/services/question.service';
import { RecordingStorageService } from '../../core/services/recording-storage.service';

type RepeatPhase = 'ready' | 'recording' | 'review';

@Component({
  selector: 'app-listen-repeat',
  imports: [RouterLink],
  templateUrl: './listen-repeat.html',
  styleUrl: './listen-repeat.scss'
})
export class ListenRepeat implements OnDestroy {
  private readonly questionService = inject(QuestionService);
  private readonly recordingStorage = inject(RecordingStorageService);

  protected readonly exercises = signal<RepeatExercise[]>([]);
  protected readonly index = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly restoring = signal(false);
  protected readonly finished = signal(false);
  protected readonly heard = signal(false);
  protected readonly phase = signal<RepeatPhase>('ready');
  protected readonly secondsLeft = signal(15);
  protected readonly recordedUrl = signal<string | null>(null);
  protected readonly permissionError = signal<string | null>(null);
  protected readonly storageNotice = signal<string | null>(null);
  protected readonly referenceReady = signal(false);
  protected readonly referenceMissing = signal(false);
  protected readonly current = computed(() => this.exercises()[this.index()]);
  protected readonly progress = computed(() => this.exercises().length ? ((this.index() + 1) / this.exercises().length) * 100 : 0);
  protected readonly progressPercent = computed(() => Math.round(this.progress()));
  protected readonly timerLabel = computed(() => `00:${this.secondsLeft().toString().padStart(2, '0')}`);

  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private timerId: number | null = null;
  private objectUrl: string | null = null;
  private restoreToken = 0;
  private destroyed = false;

  constructor() {
    this.questionService.getRepeatExercises().subscribe({
      next: exercises => {
        this.exercises.set(exercises);
        this.loading.set(false);
        void this.restoreRecording();
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      }
    });
  }

  protected markHeard(): void {
    this.heard.set(true);
  }

  protected async startRecording(): Promise<void> {
    const exercise = this.current();
    this.permissionError.set(null);
    this.storageNotice.set(null);

    if (!this.heard()) {
      this.permissionError.set('Listen to the complete sentence before recording your repetition.');
      return;
    }

    if (!exercise || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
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
      this.secondsLeft.set(exercise.recordingTime);
      this.phase.set('recording');
      this.recorder.start();
      this.startTimer();
    } catch (error) {
      this.stopTracks();
      this.permissionError.set(this.getPermissionMessage(error));
      this.phase.set('ready');
    }
  }

  protected stopRecording(): void {
    this.clearTimer();
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
  }

  protected async deleteRecording(): Promise<void> {
    const exercise = this.current();
    if (!exercise) return;

    try {
      await this.recordingStorage.delete(exercise.id);
      this.storageNotice.set(null);
    } catch {
      this.storageNotice.set('The saved copy could not be removed, but you can make a new recording now.');
    }

    this.revokeObjectUrl();
    this.recordedUrl.set(null);
    this.permissionError.set(null);
    this.heard.set(true);
    this.phase.set('ready');
  }

  protected next(): void {
    if (this.index() < this.exercises().length - 1) {
      this.index.update(value => value + 1);
      this.resetExerciseState();
      void this.restoreRecording();
      return;
    }

    this.revokeObjectUrl();
    this.finished.set(true);
  }

  protected restart(): void {
    this.index.set(0);
    this.finished.set(false);
    this.resetExerciseState();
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

  private createRecorder(stream: MediaStream): MediaRecorder {
    const mimeType = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4'
    ].find(type => MediaRecorder.isTypeSupported(type));

    return mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
  }

  private startTimer(): void {
    this.clearTimer();
    this.timerId = window.setInterval(() => {
      const nextValue = Math.max(0, this.secondsLeft() - 1);
      this.secondsLeft.set(nextValue);
      if (nextValue === 0) this.stopRecording();
    }, 1000);
  }

  private async finalizeRecording(): Promise<void> {
    this.clearTimer();
    this.stopTracks();
    if (this.destroyed) return;

    const exercise = this.current();
    const mimeType = this.recorder?.mimeType || this.chunks[0]?.type || 'audio/webm';
    const blob = new Blob(this.chunks, { type: mimeType });
    this.recorder = null;
    this.chunks = [];

    if (!exercise || !blob.size) {
      this.phase.set('ready');
      this.permissionError.set('No audio was captured. Check the microphone and try again.');
      return;
    }

    this.setRecordedBlob(blob);
    this.phase.set('review');
    this.storageNotice.set('Saving this recording on your device…');

    try {
      await this.recordingStorage.save(exercise.id, blob);
      if (!this.destroyed) this.storageNotice.set('Saved only on this device.');
    } catch {
      if (!this.destroyed) this.storageNotice.set('You can review this recording now, but it could not be saved after a reload.');
    }
  }

  private async restoreRecording(): Promise<void> {
    const exercise = this.current();
    if (!exercise) return;

    const token = ++this.restoreToken;
    this.restoring.set(true);
    try {
      const blob = await this.recordingStorage.get(exercise.id);
      if (this.destroyed || token !== this.restoreToken) return;

      if (blob) {
        this.setRecordedBlob(blob);
        this.heard.set(true);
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

  private resetExerciseState(): void {
    this.restoreToken += 1;
    this.revokeObjectUrl();
    this.recordedUrl.set(null);
    this.permissionError.set(null);
    this.storageNotice.set(null);
    this.referenceReady.set(false);
    this.referenceMissing.set(false);
    this.heard.set(false);
    this.phase.set('ready');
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
      if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
        return 'Microphone access was blocked. Allow it in the browser settings and try again.';
      }
      if (error.name === 'NotFoundError') return 'No microphone was found on this device.';
      if (error.name === 'NotReadableError') return 'The microphone is being used by another application.';
    }
    return 'The microphone could not be started. Check the browser permission and try again.';
  }
}
