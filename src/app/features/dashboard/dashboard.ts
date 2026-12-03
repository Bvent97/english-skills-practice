import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StorageService } from '../../core/services/storage.service';

@Component({ selector: 'app-dashboard', imports: [RouterLink], templateUrl: './dashboard.html', styleUrl: './dashboard.scss' })
export class Dashboard {
  protected readonly storage = inject(StorageService);
  protected readonly modules = [
    { code: 'GR', title: 'Grammar', text: 'Spot errors and choose the clearest sentence.', route: '/practice/grammar', ready: true },
    { code: 'VO', title: 'Vocabulary', text: 'Build practical vocabulary with useful context.', route: '/practice/vocabulary', ready: true },
    { code: 'LI', title: 'Listening', text: 'Understand real-world conversations and details.', route: '/practice/listening', ready: true },
    { code: 'TY', title: 'Typing', text: 'Build speed and accuracy with a timed passage.', route: '/practice/typing', ready: true },
    { code: 'CH', title: 'Chat simulation', text: 'Guide customer conversations with professional decisions.', route: '/practice/chat', ready: true },
    { code: 'RA', title: 'Reading aloud', text: 'Record and review pronunciation and fluency.', route: '/practice/reading', ready: true },
    { code: 'RP', title: 'Listen & repeat', text: 'Hear a sentence and reproduce it naturally.', route: '/practice/repeat', ready: true },
    { code: 'SP', title: 'Free speech', text: 'Describe visual scenes, record, and assess your response.', route: '/practice/free-speech', ready: true }
  ];
}
