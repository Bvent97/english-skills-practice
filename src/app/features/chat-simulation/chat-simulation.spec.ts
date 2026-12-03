import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StorageService } from '../../core/services/storage.service';
import { ChatSimulation } from './chat-simulation';

describe('ChatSimulation', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ChatSimulation],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
  });

  it('awards 100% for the best route and an exact summary', () => {
    const fixture = TestBed.createComponent(ChatSimulation);
    const http = TestBed.inject(HttpTestingController);
    const storage = TestBed.inject(StorageService);
    fixture.detectChanges();

    http.expectOne('/data/chat-scenarios.json').flush({
      schemaVersion: 1,
      contentVersion: 'test',
      items: [{
        id: 'test-chat', level: 'B1', title: 'Test scenario', customer: 'Customer', description: 'Test',
        guidelineTitle: 'Test guide', guidelines: ['Be helpful.'], openingMessage: 'Hello.', summary: 'Case complete.',
        steps: [{ id: 'step-1', options: [
          { id: 'A', text: 'Best response', score: 3, coaching: 'Correct.', customerReply: 'Thank you.' },
          { id: 'B', text: 'Weak response', score: 1, coaching: 'Review.', customerReply: 'Okay.' }
        ] }]
      }]
    });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('button.primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.response-options button') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.composer button') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.scenario-complete button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const textarea = fixture.nativeElement.querySelector('#case-summary') as HTMLTextAreaElement;
    textarea.value = 'Case complete.';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.summary-actions button.primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('100% overall');
    expect(storage.history()[0]).toMatchObject({ module: 'chat', percentage: 100 });
    http.verify();
  });
});
