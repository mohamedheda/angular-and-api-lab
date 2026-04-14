import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-auth-card',
  standalone: true,
  templateUrl: './auth-card.html',
  styleUrl: './auth-card.scss',
})
export class AuthCardComponent {
  readonly title = input<string>('');
  readonly footerLabel = input<string>('');
  readonly showFooterLink = input(false);
  readonly secondaryNavigate = output<void>();

  protected onFooterClick(): void {
    this.secondaryNavigate.emit();
  }
}
