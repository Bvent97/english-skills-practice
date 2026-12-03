import { Component, DestroyRef, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { StorageService } from './core/services/storage.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private handlingBrowserBack = false;

  constructor() {
    effect(() => {
      document.documentElement.dataset['theme'] = this.storage.theme();
    });

    this.initializeBackNavigation();
    this.watchBrowserBackNavigation();
  }

  private initializeBackNavigation(): void {
    if (typeof window === 'undefined') return;

    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const currentState = window.history.state;

    window.history.replaceState({ appHomeBase: true }, '', '/');
    window.history.pushState(
      currentUrl === '/' ? { appHomeGuard: true } : { ...currentState, appManagedRoute: true },
      '',
      currentUrl
    );
  }

  private watchBrowserBackNavigation(): void {
    this.router.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(event => {
        if (event instanceof NavigationStart && event.navigationTrigger === 'popstate') {
          this.handlingBrowserBack = true;
          return;
        }

        if (!(event instanceof NavigationEnd) || !this.handlingBrowserBack) return;

        this.handlingBrowserBack = false;
        if (event.urlAfterRedirects === '/') {
          window.history.pushState({ appHomeGuard: true }, '', '/');
          return;
        }

        void this.router.navigateByUrl('/', { replaceUrl: true }).then(() => {
          window.history.pushState({ appHomeGuard: true }, '', '/');
        });
      });
  }
}
