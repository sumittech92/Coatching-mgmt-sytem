import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from './api-client';
import { AuthApiService } from './auth-api.service';

export type ApiNotificationType = 'enquiry' | 'feeSubmitted' | 'feeApproved' | 'feeRejected' | 'taskSubmitted' | 'notice' | 'homework' | 'assignment' | 'result' | 'entrance' | 'general';

/** One in-app notification of the signed-in user, raised automatically by activity in the institute. */
export interface ApiNotification {
  _id: string;
  type: ApiNotificationType;
  title: string;
  body: string | null;
  /** Frontend route to open, e.g. "/client/admissions". */
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationFeed { items: ApiNotification[]; unreadCount: number; }

export const NOTIFICATION_ICONS: Record<ApiNotificationType, string> = {
  enquiry: 'person_add', feeSubmitted: 'payments', feeApproved: 'verified', feeRejected: 'error_outline', taskSubmitted: 'assignment_turned_in',
  notice: 'campaign', homework: 'edit_note', assignment: 'assignment', result: 'emoji_events', entrance: 'assignment_ind', general: 'notifications'
};

/** Thin client for crm-backend /notification routes (always the signed-in user's own notifications). */
@Injectable({ providedIn: 'root' })
export class NotificationApiService {
  private readonly base = `${environment.apiUrl}/notification`;

  constructor(private http: HttpClient) {}

  /** Latest 30 notifications plus the unread count. */
  list(accessToken: string): Observable<NotificationFeed> {
    return this.request(this.http.get<ApiResponse<NotificationFeed>>(this.base, { headers: this.headers(accessToken) }));
  }

  markRead(accessToken: string, id: string): Observable<{ notification: ApiNotification; unreadCount: number }> {
    return this.request(this.http.patch<ApiResponse<{ notification: ApiNotification; unreadCount: number }>>(`${this.base}/${id}/read`, {}, { headers: this.headers(accessToken) }));
  }

  markAllRead(accessToken: string): Observable<{ updated: number; unreadCount: number }> {
    return this.request(this.http.patch<ApiResponse<{ updated: number; unreadCount: number }>>(`${this.base}/read-all`, {}, { headers: this.headers(accessToken) }));
  }

  private headers(accessToken: string): HttpHeaders { return new HttpHeaders({ accesstoken: accessToken }); }

  private request<T>(call: Observable<ApiResponse<T>>): Observable<T> {
    return call.pipe(
      map(response => response.data),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }
}
