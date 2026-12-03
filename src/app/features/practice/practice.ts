import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({ selector: 'app-practice', imports: [RouterLink], templateUrl: './practice.html', styleUrl: './practice.scss' })
export class Practice {
  protected readonly modules = [
    { title: 'Grammar', tag: 'Objective', meta: '8 questions · instant feedback', text: 'Practice verb forms, articles, agreement, and common sentence errors.', route: '/practice/grammar', ready: true },
    { title: 'Vocabulary', tag: 'Objective', meta: '10 questions · instant feedback', text: 'Learn meaning, synonyms, antonyms, and words used in context.', route: '/practice/vocabulary', ready: true },
    { title: 'Listening', tag: 'Audio', meta: '2 conversations · your MP3 files', text: 'Listen once or repeat in practice mode, then answer for meaning and detail.', route: '/practice/listening', ready: true },
    { title: 'Typing', tag: 'Fluency', meta: '1 practice + 1 scored · 60 seconds', text: 'Type an exact passage and measure words per minute, accuracy, and completion.', route: '/practice/typing', ready: true },
    { title: 'Chat simulation', tag: 'Customer care', meta: '2 scenarios · adaptive scoring', text: 'Choose professional replies, follow the correct process, and write an exact case summary.', route: '/practice/chat', ready: true },
    { title: 'Reading aloud', tag: 'Speaking', meta: '8 sentences · local recording', text: 'Read, record locally, and compare your delivery with a reference.', route: '/practice/reading', ready: true },
    { title: 'Listen & repeat', tag: 'Speaking', meta: '27 sentences · listen before recording', text: 'Listen carefully and record a natural repetition of the sentence.', route: '/practice/repeat', ready: true },
    { title: 'Free speech', tag: 'Speaking', meta: '7 scenes · 30 sec prep + 45 sec speech', text: 'Describe a visual scene, record your response, and assess it with a clear rubric.', route: '/practice/free-speech', ready: true }
  ];
}
