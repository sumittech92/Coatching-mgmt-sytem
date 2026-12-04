import { Injectable, NgZone } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subject, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

const SW_URL = '/firebase-messaging-sw.js';
const SW_SCOPE = '/firebase-cloud-messaging-push-scope';
const TOKEN_KEY = 'pushToken';

export type PushState = 'unsupported' | 'off' | 'default' | 'denied' | 'granted';
export interface PushMessage { title: string; body?: string; link?: string; type?: string; }

/**
 * Browser push notifications through Firebase Cloud Messaging (free).
 * Turned off until `environment.firebase` (web app config + VAPID key) is filled in.
 * The browser's FCM token is saved on the backend so new in-app notifications are also pushed to it.
 */
@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  /** Push messages that arrived while a tab of the app was visible. */
  readonly received$ = new Subject<PushMessage>();
  private listening = false;
  private readonly base = `${environment.apiUrl}/notification/device-token`;

  constructor(private http: HttpClient, private router: Router, private zone: NgZone) {}

  /** Firebase is configured for this build. */
  get configured(): boolean {
    const config = environment.firebase;
    return !!(config?.apiKey && config.projectId && config.messagingSenderId && config.appId && config.vapidKey);
  }

  get supported(): boolean {
    return typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  get state(): PushState {
    if (!this.configured) return 'off';
    if (!this.supported) return 'unsupported';
    return Notification.permission;
  }

  /** On sign-in / app start: re-registers silently when the user already allowed notifications. Never prompts. */
  async resume(accessToken: string): Promise<void> {
    this.listen();
    if (this.state === 'granted') await this.register(accessToken).catch(error => console.warn('Push notifications:', error));
  }

  /** Asks for permission (call from a click) and registers this browser. Returns the resulting state. */
  async enable(accessToken: string): Promise<PushState> {
    if (this.state !== 'default' && this.state !== 'granted') return this.state;
    const permission = await Notification.requestPermission();
    if (permission === 'granted') await this.register(accessToken);
    return this.state;
  }

  /** On sign-out: stops push to this browser for the user. Best effort. */
  async disable(accessToken: string): Promise<void> {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    localStorage.removeItem(TOKEN_KEY);
    await firstValueFrom(this.http.delete(this.base, { headers: this.headers(accessToken), body: { token } })).catch(() => undefined);
  }

  private async register(accessToken: string): Promise<void> {
    const config = environment.firebase!;
    const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
    if (!(await isSupported())) return;
    const app = getApps()[0] ?? initializeApp({ apiKey: config.apiKey, authDomain: config.authDomain, projectId: config.projectId, messagingSenderId: config.messagingSenderId, appId: config.appId });
    const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
    const token = await getToken(getMessaging(app), { vapidKey: config.vapidKey, serviceWorkerRegistration: registration });
    if (!token) return;
    await firstValueFrom(this.http.post(this.base, { token }, { headers: this.headers(accessToken) }));
    localStorage.setItem(TOKEN_KEY, token);
  }

  /** Messages from the service worker: a push while the tab is visible, or a notification click. */
  private listen(): void {
    if (this.listening || !this.configured || !this.supported) return;
    this.listening = true;
    navigator.serviceWorker.addEventListener('message', event => {
      const data = event.data;
      if (data?.source !== 'app-push') return;
      this.zone.run(() => {
        if (data.action === 'open') { if (data.link) this.router.navigateByUrl(data.link); }
        else this.received$.next({ title: data.title, body: data.body, link: data.link, type: data.type });
      });
    });
    // Delivers messages queued before this listener was added.
    navigator.serviceWorker.startMessages();
  }

  private headers(accessToken: string): HttpHeaders { return new HttpHeaders({ accesstoken: accessToken }); }
}
