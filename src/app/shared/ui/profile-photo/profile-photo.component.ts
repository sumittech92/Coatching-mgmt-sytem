import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AuthApiService } from '../../../core/auth-api.service';
import { MockAuthService } from '../../../core/mock-auth.service';
import { ToastService } from '../../../core/toast.service';

/**
 * The signed-in person's own photo with Change / Remove (any role). Saves straight to the account and updates the
 * session, so the header and sidebar avatars change at once. Demo sessions can't change it.
 */
@Component({ selector: 'app-profile-photo', templateUrl: './profile-photo.component.html', styleUrls: ['./profile-photo.component.scss'] })
export class ProfilePhotoComponent {
  /** Shown when there is no photo. */
  @Input() name = '';
  /** Photo from somewhere else (e.g. the student record) when the session has none yet. */
  @Input() fallback: string | null = null;
  @Input() size = 88;
  @Output() changed = new EventEmitter<string | null>();
  busy = false;
  private static readonly TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  private static readonly MAX_BYTES = 5 * 1024 * 1024;

  constructor(public auth: MockAuthService, private api: AuthApiService, private toast: ToastService) {}

  get photo(): string | null { return this.auth.profileImage || this.fallback; }
  get initials(): string { return (this.name || this.auth.displayName || '?').replace(/^(Dr|Mrs|Mr|Ms)\.\s*/, '').split(/\s+/).filter(Boolean).map(word => word[0]).join('').slice(0, 2).toUpperCase(); }
  get canEdit(): boolean { return !!this.auth.token; }

  pick(input: HTMLInputElement): void { if (this.canEdit && !this.busy) { input.value = ''; input.click(); } }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.auth.token) return;
    if (!ProfilePhotoComponent.TYPES.includes(file.type)) { this.toast.error('Choose a JPG, PNG or WebP photo.'); return; }
    if (file.size > ProfilePhotoComponent.MAX_BYTES) { this.toast.error(`Photo is too large (${(file.size / 1048576).toFixed(1)} MB). Maximum size is 5 MB.`); return; }
    this.busy = true;
    this.api.uploadProfilePhoto(this.auth.token, file).subscribe({
      next: ({ profileImage }) => { this.busy = false; this.auth.setProfileImage(profileImage); this.changed.emit(profileImage); this.toast.success('Profile photo updated.'); },
      error: (error: Error) => { this.busy = false; this.toast.error(error.message); }
    });
  }

  remove(): void {
    if (!this.auth.token || this.busy) return;
    this.busy = true;
    this.api.removeProfilePhoto(this.auth.token).subscribe({
      next: () => { this.busy = false; this.auth.setProfileImage(null); this.changed.emit(null); this.toast.success('Profile photo removed.'); },
      error: (error: Error) => { this.busy = false; this.toast.error(error.message); }
    });
  }
}
