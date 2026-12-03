import { Component, inject, signal } from '@angular/core';
import { Theme } from '../../core/models/practice.model';
import { StorageService } from '../../core/services/storage.service';

@Component({ selector: 'app-settings', templateUrl: './settings.html', styleUrl: './settings.scss' })
export class Settings {
  protected readonly storage = inject(StorageService);
  protected readonly cleared = signal(false);

  // Level selection is reserved for a future phase with real per-level content filtering.
  protected changeTheme(theme: Theme): void { this.storage.setTheme(theme); }
  protected clearHistory(): void { this.storage.clearHistory(); this.cleared.set(true); }
}
