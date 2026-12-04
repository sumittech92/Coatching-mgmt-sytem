import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationDialogService } from './confirmation-dialog.service';
import { MockAuthService } from './mock-auth.service';
import { PushNotificationService } from './push-notification.service';
import { ToastService } from './toast.service';

/** One log-out flow for every panel (header menu, sidebar, student portal): confirm, end session, back to /login. */
@Injectable({ providedIn: 'root' })
export class SignOutService {
  constructor(private confirm: ConfirmationDialogService, private auth: MockAuthService, private router: Router, private toast: ToastService, private push: PushNotificationService) {}

  signOut(): void {
    this.confirm.confirm({ title: 'Log out?', message: 'You will need to sign in again to continue.', confirmLabel: 'Log out' }).subscribe(async ok => {
      if (!ok) return;
      // Stop push to this browser while the token still works (gives up after 3 s so sign-out never hangs).
      const token = this.auth.token;
      if (token) await Promise.race([this.push.disable(token), new Promise(resolve => setTimeout(resolve, 3000))]);
      this.auth.logout();
      this.router.navigateByUrl('/login');
      this.toast.info('You have been signed out.');
    });
  }
}
