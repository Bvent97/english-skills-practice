import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StorageService } from '../../core/services/storage.service';
import { Typing } from './typing';

describe('Typing', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Typing],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('runs practice, scores the assessment, and stores the result', () => {
    const fixture = TestBed.createComponent(Typing);
    const storage = TestBed.inject(StorageService);
    fixture.detectChanges();

    const start = fixture.nativeElement.querySelector('button.primary-button') as HTMLButtonElement;
    start.click();
    fixture.detectChanges();

    let textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Clear communication';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const continueButton = fixture.nativeElement.querySelector('button.primary-button') as HTMLButtonElement;
    continueButton.click();
    fixture.detectChanges();

    const passage = (fixture.nativeElement.querySelector('.passage') as HTMLElement).textContent ?? '';
    textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = passage;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const submit = fixture.nativeElement.querySelector('button.primary-button') as HTMLButtonElement;
    submit.click();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Your typing results');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('100%');
    expect(storage.history()).toHaveLength(1);
    expect(storage.history()[0]).toMatchObject({ module: 'typing', percentage: 100 });
  });
});
