import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-agendly-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inline-flex align-items-center gap-2" [ngClass]="containerClass">
      <!-- Icon Squircle -->
      <svg
        [attr.width]="iconSize"
        [attr.height]="iconSize"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="flex-shrink-0 drop-shadow-sm"
      >
        <!-- Gradient definition -->
        <defs>
          <linearGradient id="agendlyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#10B981" />
            <stop offset="100%" stop-color="#059669" />
          </linearGradient>
          <linearGradient id="checkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#10B981" />
            <stop offset="100%" stop-color="#047857" />
          </linearGradient>
        </defs>

        <!-- Squircle Base -->
        <rect width="64" height="64" rx="16" fill="url(#agendlyGrad)" />

        <!-- Calendar White Body -->
        <rect x="14" y="16" width="36" height="34" rx="6" fill="#FFFFFF" />

        <!-- Binder Rings / Loops -->
        <rect x="21" y="12" width="4" height="7" rx="2" fill="#D1FAE5" stroke="#059669" stroke-width="1.5" />
        <rect x="39" y="12" width="4" height="7" rx="2" fill="#D1FAE5" stroke="#059669" stroke-width="1.5" />

        <!-- Calendar Fold at bottom-right -->
        <path d="M42 50 L50 42 L42 42 Z" fill="#E2E8F0" />

        <!-- Big Dynamic Checkmark in Emerald -->
        <path
          d="M20 32 L28 40 L46 22"
          stroke="url(#checkGrad)"
          stroke-width="5.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>

      <!-- Typography -->
      @if (showText) {
        <div class="flex flex-column" [ngClass]="textClass">
          <span class="font-extrabold tracking-tight line-height-1" [ngStyle]="{ 'font-size': fontSize, 'color': textColor }">
            Agendly<span style="color: #10B981;">.</span>
          </span>
          @if (subtitle) {
            <span class="text-xs font-semibold uppercase tracking-wider text-500 line-height-1 mt-1">
              Agendamento Inteligente
            </span>
          }
        </div>
      }
    </div>
  `
})
export class AgendlyLogoComponent {
  @Input() iconSize: number = 36;
  @Input() fontSize: string = '1.35rem';
  @Input() showText: boolean = true;
  @Input() subtitle: boolean = false;
  @Input() textColor: string = '#0F172A';
  @Input() containerClass: string = '';
  @Input() textClass: string = '';
}
