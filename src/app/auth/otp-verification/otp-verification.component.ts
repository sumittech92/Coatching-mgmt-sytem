import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { NgOtpInputComponent } from 'ng-otp-input';
import { PasswordResetState } from '../password-reset-state';
import { ToastService } from '../../core/toast.service';
import { AuthApiService } from '../../core/auth-api.service';

// Twilio Verify sends a 6-digit code by SMS ("Code length" 6 on the Verify service). Test mode without Twilio: 123456.
const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

@Component({ selector: 'app-otp-verification', templateUrl: './otp-verification.component.html' })
export class OtpVerificationComponent implements OnInit, OnDestroy {
  @ViewChild(NgOtpInputComponent) otpInput?: NgOtpInputComponent;
  readonly otpLength = OTP_LENGTH;
  readonly config = { length: OTP_LENGTH, allowNumbersOnly: true, inputClass: 'otp-box' };
  phone = '';
  /** No SMS is sent (Twilio not set up on the backend); the code is 123456. */
  testMode = false;
  /** The mobile number the SMS went to, masked by the backend. */
  sentTo = '';
  otp = '';
  invalid = false;
  /** Message shown under the boxes after the server rejects the code. */
  serverError = '';
  loading = false;
  resending = false;
  secondsLeft = RESEND_SECONDS;
  private timer?: ReturnType<typeof setInterval>;

  constructor(private router: Router, private resetState: PasswordResetState, private api: AuthApiService, private toast: ToastService) {}

  ngOnInit(): void {
    const state = this.resetState.value;
    // Without a reset token from step 1 there is nothing to verify.
    if (!state?.resetToken) { this.router.navigateByUrl('/forgot-password'); return; }
    this.phone = state.phone;
    this.testMode = !!state.testMode;
    this.sentTo = state.sentTo || state.phone;
    this.startTimer();
  }

  ngOnDestroy(): void { clearInterval(this.timer); }

  onOtpChange(value: string): void {
    this.otp = value;
    this.invalid = false;
    this.serverError = '';
  }

  verify(): void {
    const state = this.resetState.value;
    if (this.otp.length < this.otpLength) { this.invalid = true; this.serverError = ''; this.toast.error(`Please enter all ${this.otpLength} digits.`); return; }
    if (!state?.resetToken) { this.router.navigateByUrl('/forgot-password'); return; }
    if (this.loading) return;
    this.loading = true;
    this.api.verifyOtp(state.resetToken, this.otp).subscribe({
      next: ({ accessToken, accounts }) => {
        this.loading = false;
        this.resetState.set({ ...state, verifiedToken: accessToken, accounts: accounts ?? [] });
        this.toast.success('OTP verified. Set your new password.');
        this.router.navigateByUrl('/reset-password');
      },
      error: (error: Error) => {
        this.loading = false;
        this.otpInput?.setValue('');
        this.otp = '';
        this.invalid = true;
        // The backend rejects a wrong code with a 400 validation message; show something readable instead.
        this.serverError = /must be|invalid reset token or otp/i.test(error.message) ? 'That code is not correct. Please try again.' : error.message;
        this.toast.error(this.serverError);
      }
    });
  }

  resend(): void {
    const state = this.resetState.value;
    if (!state) { this.router.navigateByUrl('/forgot-password'); return; }
    if (this.resending) return;
    this.otpInput?.setValue('');
    this.otp = '';
    this.invalid = false;
    this.serverError = '';
    this.resending = true;
    this.api.forgotPassword(state.phoneNumber).subscribe({
      next: ({ accessToken, testMode, sentTo }) => {
        this.resending = false;
        this.testMode = !!testMode;
        this.sentTo = sentTo || state.phone;
        this.resetState.set({ ...state, resetToken: accessToken, verifiedToken: undefined, accounts: undefined, testMode: !!testMode, sentTo });
        this.startTimer();
        this.toast.success('A new OTP has been sent.');
      },
      error: (error: Error) => {
        this.resending = false;
        this.toast.error(error.message);
      }
    });
  }

  private startTimer(): void {
    clearInterval(this.timer);
    this.secondsLeft = RESEND_SECONDS;
    this.timer = setInterval(() => {
      this.secondsLeft--;
      if (this.secondsLeft <= 0) clearInterval(this.timer);
    }, 1000);
  }
}
