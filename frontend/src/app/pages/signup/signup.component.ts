import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SignupErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

@Component({
  selector: 'app-signup',
  imports: [RouterLink, FormsModule],
  templateUrl: './signup.component.html',
})
export class SignupComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly redirectTo = this.readRedirect();

  readonly fullName = signal('');
  readonly email = signal('');
  readonly password = signal('');
  readonly confirmPassword = signal('');
  readonly showPassword = signal(false);
  readonly errors = signal<SignupErrors>({});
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

  private validateForm(): SignupErrors {
    const nextErrors: SignupErrors = {};
    const cleanedName = this.fullName().trim();

    if (!cleanedName) {
      nextErrors.fullName = 'Full name is required.';
    } else if (cleanedName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }

    if (!this.email().trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(this.email().trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!this.password()) {
      nextErrors.password = 'Password is required.';
    } else if (this.password().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (!this.confirmPassword()) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (this.confirmPassword() !== this.password()) {
      nextErrors.confirmPassword = 'Passwords do not match.';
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
      await this.auth.signup(
        this.fullName().trim(),
        this.email().trim(),
        this.password()
      );
      this.router.navigateByUrl(this.redirectTo, { replaceUrl: true });
    } catch (err: any) {
      this.serverError.set(
        err?.message || 'Could not create your account. Please try again.'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
