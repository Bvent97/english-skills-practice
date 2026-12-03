import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Home | English Practice', loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) },
  { path: 'practice', title: 'Choose practice | English Practice', loadComponent: () => import('./features/practice/practice').then(m => m.Practice) },
  { path: 'practice/grammar', title: 'Grammar practice | English Practice', data: { kind: 'grammar' }, loadComponent: () => import('./features/quiz/quiz').then(m => m.Quiz) },
  { path: 'practice/vocabulary', title: 'Vocabulary practice | English Practice', data: { kind: 'vocabulary' }, loadComponent: () => import('./features/quiz/quiz').then(m => m.Quiz) },
  { path: 'practice/listening', title: 'Listening practice | English Practice', loadComponent: () => import('./features/listening/listening').then(m => m.Listening) },
  { path: 'practice/typing', title: 'Typing practice | English Practice', loadComponent: () => import('./features/typing/typing').then(m => m.Typing) },
  { path: 'practice/chat', title: 'Chat simulation | English Practice', loadComponent: () => import('./features/chat-simulation/chat-simulation').then(m => m.ChatSimulation) },
  { path: 'practice/reading', title: 'Reading aloud | English Practice', loadComponent: () => import('./features/reading-aloud/reading-aloud').then(m => m.ReadingAloud) },
  { path: 'practice/repeat', title: 'Listen and repeat | English Practice', loadComponent: () => import('./features/listen-repeat/listen-repeat').then(m => m.ListenRepeat) },
  { path: 'practice/free-speech', title: 'Free Speech | English Practice', loadComponent: () => import('./features/free-speech/free-speech').then(m => m.FreeSpeech) },
  { path: 'practice/:module', title: 'Practice module | English Practice', loadComponent: () => import('./features/coming-soon/coming-soon').then(m => m.ComingSoon) },
  { path: 'history', title: 'History | English Practice', loadComponent: () => import('./features/history/history').then(m => m.History) },
  { path: 'settings', title: 'Settings | English Practice', loadComponent: () => import('./features/settings/settings').then(m => m.Settings) },
  { path: 'results', redirectTo: 'history', pathMatch: 'full' },
  { path: '**', title: 'Page not found | English Practice', loadComponent: () => import('./features/not-found/not-found').then(m => m.NotFound) }
];
