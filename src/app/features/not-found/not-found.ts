import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({ selector: 'app-not-found', imports: [RouterLink], template: `<div class="page"><section class="not-found card"><p class="eyebrow">404</p><h1>That page is not part of this practice.</h1><p>Return home or choose an available module.</p><div><a class="primary-button" routerLink="/">Go home</a><a class="secondary-button" routerLink="/practice">Choose practice</a></div></section></div>`, styles: [`.not-found{max-width:52rem;margin:2rem auto 0;padding:clamp(2rem,7vw,5rem);text-align:center}.not-found p:not(.eyebrow){color:var(--muted)}.not-found div{display:flex;justify-content:center;flex-wrap:wrap;gap:.75rem;margin-top:1.5rem}`] })
export class NotFound {}
