import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MultipleChoiceQuestion, QuestionKind } from '../../core/models/practice.model';
import { QuestionService } from '../../core/services/question.service';
import { StorageService } from '../../core/services/storage.service';

@Component({ selector: 'app-quiz', imports: [RouterLink], templateUrl: './quiz.html', styleUrl: './quiz.scss' })
export class Quiz {
  private readonly route = inject(ActivatedRoute);
  private readonly questionsService = inject(QuestionService);
  protected readonly storage = inject(StorageService);

  protected readonly kind = this.route.snapshot.data['kind'] as QuestionKind;
  protected readonly title = this.kind === 'grammar' ? 'Grammar practice' : 'Vocabulary practice';
  protected readonly subtitle = this.kind === 'grammar'
    ? 'Choose the clearest and most accurate answer.'
    : 'Use meaning and context to choose the best answer.';
  protected readonly questions = signal<MultipleChoiceQuestion[]>([]);
  protected readonly index = signal(0);
  protected readonly selectedOptionId = signal<string | null>(null);
  protected readonly correct = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly finished = signal(false);
  protected readonly current = computed(() => this.questions()[this.index()]);
  protected readonly progress = computed(() => this.questions().length ? ((this.index() + 1) / this.questions().length) * 100 : 0);
  protected readonly percentage = computed(() => this.questions().length ? Math.round((this.correct() / this.questions().length) * 100) : 0);

  constructor() {
    this.questionsService.getQuestions(this.kind).subscribe({
      next: questions => { this.questions.set(questions); this.loading.set(false); },
      error: () => { this.loadError.set(true); this.loading.set(false); }
    });
  }

  protected choose(optionId: string): void {
    if (this.selectedOptionId()) return;
    this.selectedOptionId.set(optionId);
    if (optionId === this.current().correctOptionId) this.correct.update(value => value + 1);
  }

  protected optionState(optionId: string): string {
    const selected = this.selectedOptionId();
    if (!selected) return '';
    if (optionId === this.current().correctOptionId) return 'correct';
    return optionId === selected ? 'incorrect' : 'muted';
  }

  protected next(): void {
    if (!this.selectedOptionId()) return;
    if (this.index() < this.questions().length - 1) {
      this.index.update(value => value + 1);
      this.selectedOptionId.set(null);
      return;
    }
    this.finished.set(true);
    this.storage.addResult({
      id: crypto.randomUUID(), module: this.kind, level: this.storage.selectedLevel(),
      correct: this.correct(), total: this.questions().length, percentage: this.percentage(), completedAt: new Date().toISOString()
    });
  }

  protected restart(): void {
    this.index.set(0); this.selectedOptionId.set(null); this.correct.set(0); this.finished.set(false);
  }
}
