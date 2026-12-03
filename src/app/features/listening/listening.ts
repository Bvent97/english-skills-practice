import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ListeningSet } from '../../core/models/practice.model';
import { QuestionService } from '../../core/services/question.service';
import { StorageService } from '../../core/services/storage.service';

@Component({ selector: 'app-listening', imports: [RouterLink], templateUrl: './listening.html', styleUrl: './listening.scss' })
export class Listening {
  private readonly questionService = inject(QuestionService);
  protected readonly storage = inject(StorageService);
  protected readonly sets = signal<ListeningSet[]>([]);
  protected readonly index = signal(0);
  protected readonly questionIndex = signal(0);
  protected readonly selected = signal<string | null>(null);
  protected readonly correct = signal(0);
  protected readonly audioReady = signal(false);
  protected readonly audioMissing = signal(false);
  protected readonly audioCompleted = signal(false);
  protected readonly finished = signal(false);
  protected readonly loading = signal(true);
  protected readonly current = computed(() => this.sets()[this.index()]);
  protected readonly question = computed(() => this.current()?.questions[this.questionIndex()]);
  protected readonly totalQuestions = computed(() => this.sets().reduce((total, set) => total + set.questions.length, 0));
  protected readonly questionNumber = computed(() => {
    const previousQuestions = this.sets()
      .slice(0, this.index())
      .reduce((total, set) => total + set.questions.length, 0);
    return previousQuestions + this.questionIndex() + 1;
  });
  protected readonly percentage = computed(() => this.totalQuestions() ? Math.round(this.correct() / this.totalQuestions() * 100) : 0);
  protected readonly nextLabel = computed(() => {
    const set = this.current();
    if (set && this.questionIndex() < set.questions.length - 1) return 'Next question';
    return this.index() === this.sets().length - 1 ? 'See results' : 'Next conversation';
  });

  constructor() {
    this.questionService.getListeningSets().subscribe({
      next: sets => { this.sets.set(sets); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  protected choose(id: string): void {
    if (this.selected()) return;
    const question = this.question();
    if (!question) return;
    this.selected.set(id);
    if (id === question.correctOptionId) this.correct.update(value => value + 1);
  }

  protected completeAudio(): void {
    this.audioCompleted.set(true);
  }

  protected next(audio: HTMLAudioElement): void {
    const set = this.current();
    if (set && this.questionIndex() < set.questions.length - 1) {
      this.questionIndex.update(value => value + 1);
      this.selected.set(null);
      return;
    }

    if (this.index() < this.sets().length - 1) {
      this.index.update(value => value + 1);
      this.questionIndex.set(0);
      this.selected.set(null);
      this.audioReady.set(false);
      this.audioMissing.set(false);
      this.audioCompleted.set(false);
      queueMicrotask(() => audio.load());
      return;
    }
    this.finished.set(true);
    this.storage.addResult({ id: crypto.randomUUID(), module: 'listening', level: this.storage.selectedLevel(), correct: this.correct(), total: this.totalQuestions(), percentage: this.percentage(), completedAt: new Date().toISOString() });
  }

  protected retry(audio: HTMLAudioElement): void {
    this.audioMissing.set(false);
    this.audioReady.set(false);
    this.audioCompleted.set(false);
    audio.load();
  }
}
