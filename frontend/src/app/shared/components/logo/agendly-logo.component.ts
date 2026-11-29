import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-agendly-logo',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './agendly-logo.component.html',
  styleUrls: ['./agendly-logo.component.scss']
})
export class AgendlyLogoComponent {
  @Input() iconSize: number = 36;
  @Input() fontSize: string = '1.35rem';
  @Input() showText: boolean = true;
  @Input() subtitle: boolean = false;
  @Input() textColor: string = 'var(--text-color, #0F172A)';
  @Input() containerClass: string = '';
  @Input() textClass: string = '';
}
