import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StorageService } from '../../core/services/storage.service';

@Component({ selector: 'app-history', imports: [DatePipe, RouterLink], templateUrl: './history.html', styleUrl: './history.scss' })
export class History { protected readonly storage = inject(StorageService); }
