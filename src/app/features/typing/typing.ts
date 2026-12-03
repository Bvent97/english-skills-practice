import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StorageService } from '../../core/services/storage.service';

type TypingPhase = 'instructions' | 'practice' | 'assessment' | 'result';

interface TypingResult {
  wpm: number;
  accuracy: number;
  completion: number;
  correctCharacters: number;
  totalCharacters: number;
  elapsedSeconds: number;
}

@Component({
  selector: 'app-typing',
  imports: [RouterLink],
  templateUrl: './typing.html',
  styleUrl: './typing.scss'
})
export class Typing implements OnDestroy {
  private readonly storage = inject(StorageService);
  private readonly duration = 60;
  private timer: ReturnType<typeof setInterval> | null = null;
  private resultSaved = false;

  protected readonly phase = signal<TypingPhase>('instructions');
  protected readonly typed = signal('');
  protected readonly secondsLeft = signal(this.duration);
  protected readonly finalResult = signal<TypingResult | null>(null);

  protected readonly practicePassage = 'Clear communication helps teams solve problems quickly and provide better service to every customer.';
  protected readonly assessmentPassage = 'I am writing to ask whether it would be possible for you to provide a reference for me. If you were able to attest to my qualifications for employment, and the skills I attained during my tenure at ABC Company, I would sincerely appreciate it. A positive reference from you would enhance my prospects of achieving my career goals.';

  protected readonly activePassage = computed(() => this.phase() === 'practice' ? this.practicePassage : this.assessmentPassage);
  protected readonly elapsedSeconds = computed(() => Math.max(1, this.duration - this.secondsLeft()));
  protected readonly correctCharacters = computed(() => this.countCorrect(this.typed(), this.activePassage()));
  protected readonly accuracy = computed(() => this.typed().length
    ? Math.round(this.correctCharacters() / this.typed().length * 100)
    : 100);
  protected readonly wpm = computed(() => Math.round((this.typed().length / 5) / (this.elapsedSeconds() / 60)));
  protected readonly completion = computed(() => Math.min(100, Math.round(this.typed().length / this.activePassage().length * 100)));
  protected readonly timerLabel = computed(() => `00:${this.secondsLeft().toString().padStart(2, '0')}`);
  protected readonly passageCharacters = computed(() => {
    const typed = this.typed();
    return [...this.activePassage()].map((character, index) => ({
      character,
      state: index >= typed.length ? 'pending' : typed[index] === character ? 'correct' : 'incorrect'
    }));
  });

  protected startPractice(): void {
    this.startPhase('practice');
  }

  protected startAssessment(): void {
    this.startPhase('assessment');
  }

  protected updateTyped(event: Event): void {
    this.typed.set((event.target as HTMLTextAreaElement).value);
  }

  protected submit(): void {
    if (this.phase() === 'practice') this.startAssessment();
    else if (this.phase() === 'assessment') this.finishAssessment();
  }

  protected restart(): void {
    this.stopTimer();
    this.resultSaved = false;
    this.typed.set('');
    this.secondsLeft.set(this.duration);
    this.finalResult.set(null);
    this.phase.set('instructions');
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private startPhase(phase: 'practice' | 'assessment'): void {
    this.stopTimer();
    this.phase.set(phase);
    this.typed.set('');
    this.secondsLeft.set(this.duration);
    this.timer = setInterval(() => {
      if (this.secondsLeft() <= 1) {
        this.secondsLeft.set(0);
        phase === 'practice' ? this.startAssessment() : this.finishAssessment();
        return;
      }
      this.secondsLeft.update(value => value - 1);
    }, 1000);
    queueMicrotask(() => document.querySelector<HTMLTextAreaElement>('#typing-input')?.focus());
  }

  private finishAssessment(): void {
    if (this.phase() !== 'assessment') return;
    this.stopTimer();
    const passage = this.assessmentPassage;
    const correctCharacters = this.countCorrect(this.typed(), passage);
    const elapsedSeconds = Math.max(1, this.duration - this.secondsLeft());
    const result: TypingResult = {
      wpm: Math.round((this.typed().length / 5) / (elapsedSeconds / 60)),
      accuracy: this.typed().length ? Math.round(correctCharacters / this.typed().length * 100) : 0,
      completion: Math.min(100, Math.round(this.typed().length / passage.length * 100)),
      correctCharacters,
      totalCharacters: passage.length,
      elapsedSeconds
    };
    this.finalResult.set(result);
    this.phase.set('result');
    if (!this.resultSaved) {
      this.storage.addResult({
        id: crypto.randomUUID(),
        module: 'typing',
        level: this.storage.selectedLevel(),
        correct: correctCharacters,
        total: passage.length,
        percentage: result.accuracy,
        completedAt: new Date().toISOString()
      });
      this.resultSaved = true;
    }
  }

  private countCorrect(value: string, target: string): number {
    let correct = 0;
    for (let index = 0; index < value.length && index < target.length; index += 1) {
      if (value[index] === target[index]) correct += 1;
    }
    return correct;
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
