import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { PasswordResetState } from '../password-reset-state';
import { passwordStrength, passwordsMatch } from '../signup-validators';
import { ToastService } from '../../core/toast.service';
import { AuthApiService, ResetAccount } from '../../core/auth-api.service';

const ROLE_LABELS: Record<string, string> = { superAdmin: 'Super Admin', admin: 'Owner', teacher: 'Teacher', student: 'Student', parent: 'Parent' };

@Component({ selector: 'app-reset-password', templateUrl: './reset-password.component.html' })
export class ResetPasswordComponent implements OnInit {
  hide = true;
  hide2 = true;
  loading = false;
  saved = false;
  errorMessage = '';
  /** Accounts on the mobile number; the user picks one when there are several (e.g. parent and student). */
  accounts: ResetAccount[] = [];
  form = this.fb.nonNullable.group({
    userId: [''],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordsMatch });

  constructor(private fb: FormBuilder, private router: Router, private resetState: PasswordResetState, private api: AuthApiService, private toast: ToastService) {}

  ngOnInit(): void {
    // The OTP step must come first; a direct visit restarts the flow.
    const state = this.resetState.value;
    if (!state?.verifiedToken) { this.router.navigateByUrl('/forgot-password'); return; }
    this.accounts = state.accounts ?? [];
    if (this.accounts.length > 1) this.form.controls.userId.addValidators(Validators.required);
  }

  roleLabel(role: ResetAccount['role']): string {
    return ROLE_LABELS[role ?? ''] ?? 'Account';
  }

  get strength() { return passwordStrength(this.form.controls.password.value); }

  save(): void {
    this.errorMessage = '';
    if (this.form.invalid) { this.form.markAllAsTouched(); this.toast.invalidForm(); return; }
    const token = this.resetState.value?.verifiedToken;
    if (!token) { this.router.navigateByUrl('/forgot-password'); return; }
    if (this.loading) return;
    const { userId, password, confirmPassword } = this.form.getRawValue();
    this.loading = true;
    this.api.resetPassword(token, password, confirmPassword, this.accounts.length > 1 ? userId : null).subscribe({
      next: () => {
        this.loading = false;
        this.resetState.clear();
        this.saved = true;
        this.toast.success('Password reset successfully. Please sign in.');
      },
      error: (error: Error) => {
        this.loading = false;
        this.errorMessage = error.message;
        this.toast.error(error.message);
      }
    });
  }
}
