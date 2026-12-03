import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChatOption, ChatScenario } from '../../core/models/practice.model';
import { QuestionService } from '../../core/services/question.service';
import { StorageService } from '../../core/services/storage.service';

type ChatPhase = 'select' | 'chat' | 'summary' | 'result';

interface ChatMessage {
  role: 'customer' | 'agent';
  text: string;
}

interface ChoiceRecord {
  stepId: string;
  text: string;
  score: number;
  coaching: string;
}

interface SimulationResult {
  overall: number;
  conversation: number;
  summary: number;
  strongChoices: number;
  totalChoices: number;
}

@Component({
  selector: 'app-chat-simulation',
  imports: [RouterLink],
  templateUrl: './chat-simulation.html',
  styleUrl: './chat-simulation.scss'
})
export class ChatSimulation {
  private readonly questionService = inject(QuestionService);
  private readonly storage = inject(StorageService);
  private resultSaved = false;

  protected readonly scenarios = signal<ChatScenario[]>([]);
  protected readonly loading = signal(true);
  protected readonly phase = signal<ChatPhase>('select');
  protected readonly scenario = signal<ChatScenario | null>(null);
  protected readonly stepIndex = signal(0);
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly selectedOptionId = signal<string | null>(null);
  protected readonly composerText = signal('');
  protected readonly choices = signal<ChoiceRecord[]>([]);
  protected readonly points = signal(0);
  protected readonly complete = signal(false);
  protected readonly lastFeedback = signal<ChatOption | null>(null);
  protected readonly summaryText = signal('');
  protected readonly result = signal<SimulationResult | null>(null);

  protected readonly currentStep = computed(() => this.scenario()?.steps[this.stepIndex()]);
  protected readonly progress = computed(() => {
    const scenario = this.scenario();
    return scenario ? Math.round((this.stepIndex() + (this.complete() ? 1 : 0)) / scenario.steps.length * 100) : 0;
  });
  protected readonly conversationScore = computed(() => {
    const scenario = this.scenario();
    return scenario ? Math.round(this.points() / (scenario.steps.length * 3) * 100) : 0;
  });
  protected readonly summaryAccuracy = computed(() => {
    const target = this.scenario()?.summary ?? '';
    const value = this.summaryText();
    if (!target.length) return 0;
    let correct = 0;
    for (let index = 0; index < value.length && index < target.length; index += 1) {
      if (value[index] === target[index]) correct += 1;
    }
    return Math.round(correct / Math.max(target.length, value.length) * 100);
  });

  constructor() {
    this.questionService.getChatScenarios().subscribe({
      next: scenarios => { this.scenarios.set(scenarios); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  protected startScenario(scenario: ChatScenario): void {
    this.scenario.set(scenario);
    this.phase.set('chat');
    this.stepIndex.set(0);
    this.messages.set([{ role: 'customer', text: scenario.openingMessage }]);
    this.selectedOptionId.set(null);
    this.composerText.set('');
    this.choices.set([]);
    this.points.set(0);
    this.complete.set(false);
    this.lastFeedback.set(null);
    this.summaryText.set('');
    this.result.set(null);
    this.resultSaved = false;
  }

  protected selectOption(option: ChatOption): void {
    if (this.complete()) return;
    this.selectedOptionId.set(option.id);
    this.composerText.set(option.text);
  }

  protected send(): void {
    const scenario = this.scenario();
    const step = this.currentStep();
    const selectedId = this.selectedOptionId();
    if (!scenario || !step || !selectedId) return;
    const option = step.options.find(item => item.id === selectedId);
    if (!option) return;

    this.messages.update(items => [
      ...items,
      { role: 'agent', text: option.text },
      { role: 'customer', text: option.customerReply }
    ]);
    this.choices.update(items => [...items, { stepId: step.id, text: option.text, score: option.score, coaching: option.coaching }]);
    this.points.update(value => value + option.score);
    this.lastFeedback.set(option);
    this.selectedOptionId.set(null);
    this.composerText.set('');

    if (this.stepIndex() >= scenario.steps.length - 1) this.complete.set(true);
    else this.stepIndex.update(value => value + 1);

    queueMicrotask(() => document.querySelector('.conversation-end')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  }

  protected openSummary(): void {
    this.phase.set('summary');
    queueMicrotask(() => document.querySelector<HTMLTextAreaElement>('#case-summary')?.focus());
  }

  protected updateSummary(event: Event): void {
    this.summaryText.set((event.target as HTMLTextAreaElement).value);
  }

  protected finishSummary(): void {
    const scenario = this.scenario();
    if (!scenario || !this.summaryText().length) return;
    const conversation = this.conversationScore();
    const summary = this.summaryAccuracy();
    const overall = Math.round(conversation * 0.85 + summary * 0.15);
    const result: SimulationResult = {
      overall,
      conversation,
      summary,
      strongChoices: this.choices().filter(choice => choice.score === 3).length,
      totalChoices: scenario.steps.length
    };
    this.result.set(result);
    this.phase.set('result');

    if (!this.resultSaved) {
      this.storage.addResult({
        id: crypto.randomUUID(),
        module: 'chat',
        level: scenario.level,
        correct: overall,
        total: 100,
        percentage: overall,
        completedAt: new Date().toISOString()
      });
      this.resultSaved = true;
    }
  }

  protected chooseAnother(): void {
    this.phase.set('select');
    this.scenario.set(null);
    this.messages.set([]);
    this.result.set(null);
  }

  protected feedbackLabel(score: number): string {
    if (score === 3) return 'Best response';
    if (score === 2) return 'Acceptable response';
    if (score === 1) return 'Weak response';
    return 'Risky response';
  }
}
