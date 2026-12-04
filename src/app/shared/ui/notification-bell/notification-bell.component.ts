import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MockAuthService } from '../../../core/mock-auth.service';
import { ToastService } from '../../../core/toast.service';
import { ApiNotification, NOTIFICATION_ICONS, NotificationApiService } from '../../../core/notification-api.service';
import { PushNotificationService, PushState } from '../../../core/push-notification.service';

const POLL_MS = 60_000;

/**
 * Bell with the signed-in user's real notifications (header and student / parent portal).
 * Refreshes every minute while the tab is visible, and right away when the tab comes back or the menu opens.
 * Only for sessions with a token; demo sessions keep their sample menu.
 * With Firebase configured it also offers browser push, and refreshes at once when a push arrives.
 */
@Component({
  selector: 'app-notification-bell',
  templateUrl: './notification-bell.component.html',
  styleUrls: ['./notification-bell.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  /** Extra classes for the bell button, so it matches the bar it sits in. */
  @Input() buttonClass = '';
  /** Unread count after every refresh (e.g. for the phone tab bar dot). */
  @Output() unreadChange = new EventEmitter<number>();

  items: ApiNotification[] = [];
  unreadCount = 0;
  loaded = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private request?: Subscription;
  private pushSub?: Subscription;
  pushState: PushState = 'off';
  enablingPush = false;
  private readonly onVisible = () => { if (document.visibilityState === 'visible') this.refresh(); };

  constructor(private api: NotificationApiService, private auth: MockAuthService, private router: Router, private toast: ToastService, private push: PushNotificationService) {}

  ngOnInit(): void {
    this.refresh();
    this.timer = setInterval(() => { if (document.visibilityState === 'visible') this.refresh(); }, POLL_MS);
    document.addEventListener('visibilitychange', this.onVisible);
    this.pushState = this.push.state;
    const token = this.auth.token;
    if (token) void this.push.resume(token);
    this.pushSub = this.push.received$.subscribe(message => { this.toast.info(message.title); this.refresh(); });
  }

  /** "Turn on" in the menu: asks the browser for permission (needs this click). */
  async enablePush(event: Event): Promise<void> {
    event.stopPropagation();
    const token = this.auth.token;
    if (!token || this.enablingPush) return;
    this.enablingPush = true;
    try {
      this.pushState = await this.push.enable(token);
      if (this.pushState === 'granted') this.toast.success('Push notifications are on for this browser.');
      else if (this.pushState === 'denied') this.toast.warning('Notifications are blocked. Allow them in the browser\'s site settings.');
    } catch {
      this.toast.error('Could not turn on push notifications. Please try again.');
    } finally {
      this.enablingPush = false;
    }
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onVisible);
    this.request?.unsubscribe();
    this.pushSub?.unsubscribe();
  }

  get badge(): string { return this.unreadCount > 99 ? '99+' : String(this.unreadCount); }

  refresh(): void {
    const token = this.auth.token;
    if (!token) return;
    this.request?.unsubscribe();
    this.request = this.api.list(token).subscribe({
      next: feed => { this.items = feed.items; this.loaded = true; this.setUnread(feed.unreadCount); },
      // A missed refresh is retried on the next poll; no toast every minute.
      error: () => { this.loaded = true; }
    });
  }

  open(item: ApiNotification): void {
    const token = this.auth.token;
    if (!item.read && token) {
      item.read = true;
      this.setUnread(Math.max(0, this.unreadCount - 1));
      this.api.markRead(token, item._id).subscribe({ next: result => this.setUnread(result.unreadCount), error: () => { /* Stays read locally; the next refresh corrects it. */ } });
    }
    if (item.link) this.router.navigateByUrl(item.link);
  }

  markAllRead(event: Event): void {
    event.stopPropagation();
    const token = this.auth.token;
    if (!token || !this.unreadCount) return;
    this.items.forEach(item => item.read = true);
    this.setUnread(0);
    this.api.markAllRead(token).subscribe({ error: (error: Error) => { this.toast.error(error.message); this.refresh(); } });
  }

  icon(item: ApiNotification): string { return NOTIFICATION_ICONS[item.type] ?? 'notifications'; }

  /** "just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago", then the date. */
  ago(value: string): string {
    const date = new Date(value);
    const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
  }

  trackById(_: number, item: ApiNotification): string { return item._id; }

  private setUnread(count: number): void {
    this.unreadCount = count;
    this.unreadChange.emit(count);
  }
}
