import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({ selector: 'app-coming-soon', imports: [RouterLink], templateUrl: './coming-soon.html', styleUrl: './coming-soon.scss' })
export class ComingSoon {
  private readonly route = inject(ActivatedRoute);
  private readonly names: Record<string, { title: string; text: string }> = {
    reading: { title: 'Reading aloud', text: 'Record a short sentence locally, listen back, and compare it with a reference recording.' },
    repeat: { title: 'Listen & repeat', text: 'Play a sentence, record a repetition, and reveal the transcript only during review.' },
    'free-speech': { title: 'Free speech', text: 'Prepare for 30 seconds, speak for 45 seconds, then use a descriptive self-assessment rubric.' },
    typing: { title: 'Typing', text: 'Measure standard WPM, accuracy, and errors with clear formulas and mobile-aware behavior.' }
  };
  protected readonly module = this.names[this.route.snapshot.paramMap.get('module') ?? ''] ?? { title: 'Practice module', text: 'This module is planned for a later phase.' };
}
