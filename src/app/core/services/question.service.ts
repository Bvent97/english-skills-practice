import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ChatScenario, ChatScenarioBank, FreeSpeechBank, FreeSpeechPrompt, ListeningBank, ListeningSet, MultipleChoiceQuestion, QuestionBank, QuestionKind, ReadingBank, ReadingExercise, RepeatBank, RepeatExercise } from '../models/practice.model';

@Injectable({ providedIn: 'root' })
export class QuestionService {
  private readonly http = inject(HttpClient);

  getQuestions(kind: QuestionKind): Observable<MultipleChoiceQuestion[]> {
    return this.http.get<QuestionBank>(`/data/${kind}.json`).pipe(map(bank => bank.items));
  }

  getListeningSets(): Observable<ListeningSet[]> {
    return this.http.get<ListeningBank>('/data/listening.json').pipe(
      map(bank => bank.sets.filter(set => set.enabled !== false))
    );
  }

  getChatScenarios(): Observable<ChatScenario[]> {
    return this.http.get<ChatScenarioBank>('/data/chat-scenarios.json').pipe(map(bank => bank.items));
  }

  getReadingExercises(): Observable<ReadingExercise[]> {
    return this.http.get<ReadingBank>('/data/reading.json').pipe(map(bank => bank.items));
  }

  getRepeatExercises(): Observable<RepeatExercise[]> {
    return this.http.get<RepeatBank>('/data/repeat.json').pipe(map(bank => bank.items));
  }

  getFreeSpeechPrompts(): Observable<FreeSpeechPrompt[]> {
    return this.http.get<FreeSpeechBank>('/data/free-speech.json').pipe(map(bank => bank.items));
  }
}
