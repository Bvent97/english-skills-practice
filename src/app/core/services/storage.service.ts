import { Injectable, computed, signal } from '@angular/core';
import { Level, PracticeResult, Theme } from '../models/practice.model';

const HISTORY_KEY = 'english-practice.history.v1';
const SETTINGS_KEY = 'english-practice.settings.v1';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly results = signal<PracticeResult[]>(this.read<PracticeResult[]>(HISTORY_KEY, []));
  private readonly settings = signal<{ level: Level; theme: Theme }>(this.read(SETTINGS_KEY, { level: 'B1', theme: 'light' }));

  readonly history = this.results.asReadonly();
  readonly selectedLevel = computed(() => this.settings().level);
  readonly theme = computed(() => this.settings().theme);
  readonly completedCount = computed(() => this.results().length);
  readonly averageScore = computed(() => {
    const results = this.results();
    return results.length ? Math.round(results.reduce((sum, result) => sum + result.percentage, 0) / results.length) : 0;
  });

  addResult(result: PracticeResult): void {
    const updated = [result, ...this.results()].slice(0, 100);
    this.results.set(updated);
    this.write(HISTORY_KEY, updated);
  }

  setLevel(level: Level): void { this.updateSettings({ level }); }
  setTheme(theme: Theme): void { this.updateSettings({ theme }); }

  clearHistory(): void {
    this.results.set([]);
    localStorage.removeItem(HISTORY_KEY);
  }

  private updateSettings(patch: Partial<{ level: Level; theme: Theme }>): void {
    const updated = { ...this.settings(), ...patch };
    this.settings.set(updated);
    this.write(SETTINGS_KEY, updated);
  }

  private read<T>(key: string, fallback: T): T {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) as T : fallback;
    } catch { return fallback; }
  }

  private write(key: string, value: unknown): void {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* Keep the app usable when storage is unavailable. */ }
  }
}
