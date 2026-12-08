import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export type ApiRole = 'superAdmin' | 'admin' | 'teacher' | 'student' | 'parent';

export interface ApiUser {
  _id: string;
  /** The Auth model field. Older responses used full_Name; read the name through MockAuthService.displayName. */
  fullName?: string | null;
  /** Owners: modules the Super Admin turned off. Login also sends it to teachers and students (their institute's list). */
  disabledModules?: string[];
  full_Name: string | null;
  profileImage: string | null;
  email: string | null;
  countryCode: string | null;
  phoneNumber: string | null;
  workPlace: 'college' | 'school' | 'coaching' | null;
  address: string | null;
  role: ApiRole | null;
  isBlocked: boolean;
  workType?: 'coaching' | 'school' | null;
  createdAt?: string;
  lastLogin?: number;
  /** Wrong passwords in a row; the backend blocks the account at 8. */
  failedLoginAttempts?: number;
  /** Owners only: institute / school name and public website address (/site/<siteSlug>). */
  instituteName?: string | null;
  siteSlug?: string | null;
  /** Owner's own domain (set by the Super Admin); visiting it opens their website. */
  customDomain?: string | null;
}

interface ApiResponse<T> { success: boolean; message: string; data: T; }

export interface RegisterPayload { fullName: string; email: string; password: string; countryCode: string; phoneNumber: string; role: 'student' | 'teacher'; }
/** Owner account created by a Super Admin. The backend always saves the role as "admin". */
export interface CreateAdminPayload { fullName: string; email: string; password: string; countryCode: string; phoneNumber: string; workType?: 'coaching' | 'school'; instituteName?: string; }
// Mobile sign-in: the UI no longer shows a country code, so callers send the default (+91).
/** An account that uses the mobile number being reset (several only when the number is shared, e.g. parent and student). */
/** `sentTo`: the mobile number the SMS went to, masked (e.g. "+91 ******9743"). */
export interface ForgotPasswordResult { accessToken: string; testMode?: boolean; sentTo?: string; }

export interface ResetAccount { id: string; fullName: string | null; role: ApiRole | null; }

export type LoginPayload = { password: string } & ({ email: string } | { countryCode: string; phoneNumber: string });

/** Thin client for crm-backend /auth routes. Errors are rethrown as plain Error with the API's message. */
@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly base = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient) {}

  // The backend currently strips `role` and saves every account as a student.
  register(payload: RegisterPayload): Observable<ApiUser> {
    return this.post<ApiUser>('register', payload);
  }

  login(payload: LoginPayload): Observable<{ user: ApiUser; accessToken: string }> {
    return this.post('login', payload);
  }

  /** Sends the OTP by SMS and returns a short-lived reset token that verify-otp needs, plus the masked number. `testMode`: no SMS, the code is 123456. */
  forgotPassword(phoneNumber: string): Observable<ForgotPasswordResult> {
    return this.post('forgot-password', { phoneNumber });
  }

  /** Exchanges the reset token + OTP for a verified token that reset-password needs, plus the accounts on the number. */
  verifyOtp(resetToken: string, otp: string): Observable<{ accessToken: string; accounts?: ResetAccount[] }> {
    return this.post('verify-otp', { otp }, resetToken);
  }

  /** `userId` picks the account when the mobile number has more than one. */
  resetPassword(verifiedToken: string, newPassword: string, confirmPassword: string, userId?: string | null): Observable<unknown> {
    return this.post('reset-password', { newPassword, confirmPassword, ...(userId ? { userId } : {}) }, verifiedToken);
  }

  /** Signed-in password change for any role. The session stays signed in. */
  changePassword(accessToken: string, currentPassword: string, newPassword: string, confirmPassword: string): Observable<unknown> {
    return this.post('change-password', { currentPassword, newPassword, confirmPassword }, accessToken);
  }

  /** Own profile photo (any role): JPG / PNG / WebP up to 5 MB. Saved on the account right away. */
  uploadProfilePhoto(accessToken: string, file: File): Observable<{ profileImage: string }> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<{ success: boolean; message: string; data: { profileImage: string } }>(`${environment.apiUrl}/upload/profile-photo`, form, { headers: new HttpHeaders({ accesstoken: accessToken }) })
      .pipe(map(response => response.data), catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error)))));
  }
  removeProfilePhoto(accessToken: string): Observable<unknown> {
    return this.http.delete(`${environment.apiUrl}/upload/profile-photo`, { headers: new HttpHeaders({ accesstoken: accessToken }) })
      .pipe(catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error)))));
  }

  /** Super Admin only. */
  createAdmin(accessToken: string, payload: CreateAdminPayload): Observable<ApiUser> {
    return this.post('create-admin', { ...payload, role: 'admin' }, accessToken);
  }

  /** Super Admin only: every Owner, Teacher, Student and Parent account. */
  listUsers(accessToken: string): Observable<ApiUser[]> {
    return this.http.get<ApiResponse<ApiUser[]>>(`${this.base}/users`, { headers: new HttpHeaders({ accesstoken: accessToken }) }).pipe(
      map(response => response.data),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }

  /** Super Admin only. Unblocking also clears the wrong-password count. */
  /** Super Admin: domain that opens an owner's website ('' removes it). */
  setUserDomain(accessToken: string, userId: string, customDomain: string): Observable<ApiUser> {
    return this.http.patch<ApiResponse<ApiUser>>(`${this.base}/users/${userId}/domain`, { customDomain }, { headers: new HttpHeaders({ accesstoken: accessToken }) }).pipe(
      map(response => response.data),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }

  /** Super Admin: modules turned off for an owner's institute. */
  setUserModules(accessToken: string, userId: string, disabledModules: string[]): Observable<ApiUser> {
    return this.http.patch<ApiResponse<ApiUser>>(`${this.base}/users/${userId}/modules`, { disabledModules }, { headers: new HttpHeaders({ accesstoken: accessToken }) }).pipe(
      map(response => response.data),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }

  /** The signed-in user's turned-off modules (picks up Super Admin changes without signing in again). */
  myModules(accessToken: string): Observable<string[]> {
    return this.http.get<ApiResponse<{ disabledModules: string[] }>>(`${this.base}/modules`, { headers: new HttpHeaders({ accesstoken: accessToken }) }).pipe(
      map(response => response.data.disabledModules || []),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }

  setUserBlocked(accessToken: string, userId: string, isBlocked: boolean): Observable<ApiUser> {
    return this.http.patch<ApiResponse<ApiUser>>(`${this.base}/users/${userId}/block`, { isBlocked }, { headers: new HttpHeaders({ accesstoken: accessToken }) }).pipe(
      map(response => response.data),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }

  logout(accessToken: string): Observable<unknown> {
    return this.post('logout', {}, accessToken);
  }

  private post<T>(path: string, body: object, token?: string): Observable<T> {
    const headers = token ? new HttpHeaders({ accesstoken: token }) : undefined;
    return this.http.post<ApiResponse<T>>(`${this.base}/${path}`, body, { headers }).pipe(
      map(response => response.data),
      catchError((error: HttpErrorResponse) => throwError(() => new Error(AuthApiService.messageFor(error))))
    );
  }

  static messageFor(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Cannot reach the server. Check that the backend is running and try again.';
    // A 404 with the server's own message (e.g. "Phone number not found") shows it; a missing route doesn't have one.
    if (error.status === 404 && !error.error?.message) return 'This action is not available on the server yet.';
    return error.error?.message || 'Something went wrong. Please try again.';
  }
}
