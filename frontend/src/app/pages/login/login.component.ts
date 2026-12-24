import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LoginErrors {
  email?: string;
  password?: string;
}

@Component({
  selector: 'app-login',
  imports: [RouterLink, FormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly redirectTo = this.readRedirect();

  readonly email = signal('');
  readonly password = signal('');
  readonly showPassword = signal(false);
  readonly errors = signal<LoginErrors>({});
  readonly serverError = signal('');
  readonly isSubmitting = signal(false);

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.router.navigateByUrl(this.redirectTo, { replaceUrl: true });
      }
    });
  }

  private readRedirect(): string {
    const target = this.route.snapshot.queryParamMap.get('redirect') || '/';
    return target.startsWith('/') && !target.startsWith('//') ? target : '/';
  }

  private validateForm(): LoginErrors {
    const nextErrors: LoginErrors = {};
    if (!this.email().trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(this.email().trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!this.password()) {
      nextErrors.password = 'Password is required.';
    }

    return nextErrors;
  }

  async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.serverError.set('');
    const validationErrors = this.validateForm();
    this.errors.set(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    this.isSubmitting.set(true);
    try {
      await this.auth.login(this.email().trim(), this.password());
      this.router.navigateByUrl(this.redirectTo, { replaceUrl: true });
    } catch (err: any) {
      this.serverError.set(
        err?.message || 'Could not sign you in. Please try again.'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
