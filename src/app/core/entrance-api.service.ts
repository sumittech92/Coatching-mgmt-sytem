import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiClient, ApiResponse } from './api-client';

/** Entrance tests are only for primary classes. */
export const PRIMARY_CLASSES = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'];

export type ApiCandidateResult = 'pending' | 'qualified' | 'notQualified';
export const CANDIDATE_RESULT_LABELS: Record<ApiCandidateResult, string> = { pending: 'Pending', qualified: 'Qualified', notQualified: 'Not qualified' };

export interface ApiEntranceCandidate {
  _id?: string; rollNo?: string | null; rank?: number | null; enquiryCode: string | null; studentName: string; parentName: string | null; phoneNumber: string | null;
  marks: number | null; remarks: string | null; result?: ApiCandidateResult;
  /** "website" when the parent registered online. */
  source?: 'office' | 'website';
}
/** A school admission entrance test. Status comes from the date: scheduled → completed, or cancelled. */
export interface ApiEntrance {
  _id: string; entranceCode: string; name: string; className: string; date: string; startTime: string | null; endTime: string | null;
  venue: string | null; maxMarks: number; passMarks: number; instructions: string | null; cancelled: boolean;
  registrationOpen?: boolean; resultsPublished?: boolean;
  candidates: ApiEntranceCandidate[]; qualified: number; marked: number; topScore: number | null; averageScore: number | null; workType: 'school' | 'coaching'; status: 'scheduled' | 'completed' | 'cancelled';
}
export interface EntrancePayload {
  name: string; className: string; date: string; startTime: string | null; endTime: string | null; venue: string | null;
  maxMarks: number; passMarks: number; instructions: string | null; cancelled: boolean;
  registrationOpen?: boolean; resultsPublished?: boolean;
}
/** An open admission enquiry that can be added as a candidate. */
export interface ApiApplicant { enquiryCode: string; studentName: string; parentName: string | null; phoneNumber: string; className: string | null; }

/** A test open for online registration, as the public website sees it. */
export interface PublicEntranceTest { entranceCode: string; name: string; className: string; date: string; startTime: string | null; endTime: string | null; venue: string | null; maxMarks: number; instructions: string | null; }
export interface PublicRegistration { rollNo: string; studentName: string; alreadyRegistered: boolean; test: PublicEntranceTest; }
export interface PublicCandidate {
  rollNo: string; studentName: string; parentName: string | null; cancelled: boolean; test: PublicEntranceTest; resultsPublished: boolean;
  result: { marks: number; maxMarks: number; result: ApiCandidateResult; rank: number | null; remarks: string | null } | null;
}

/** Client for crm-backend /entrance (owners; plus the public website calls). */
@Injectable({ providedIn: 'root' })
export class EntranceApiService extends ApiClient<ApiEntrance, EntrancePayload> {
  protected readonly path = 'entrance';
  constructor(http: HttpClient) { super(http); }

  applicants(accessToken: string, className: string): Observable<ApiApplicant[]> { return this.get<ApiApplicant[]>(accessToken, '/applicants', { className }); }
  /** Qualified → enquiry "Joined", not qualified → "Rejected" (enquiries are made for hand-added candidates). */
  moveToAdmissions(accessToken: string, code: string): Observable<{ joined: number; rejected: number; pending: number; entrance: ApiEntrance }> {
    return this.request(this.http.post<ApiResponse<{ joined: number; rejected: number; pending: number; entrance: ApiEntrance }>>(`${this.base}/${code}/admissions`, {}, { headers: this.headers(accessToken) }));
  }

  // Public website (no sign-in).
  openTests(siteSlug: string): Observable<PublicEntranceTest[]> {
    return this.request(this.http.get<ApiResponse<PublicEntranceTest[]>>(`${this.base}/public/${encodeURIComponent(siteSlug)}`));
  }
  register(siteSlug: string, entranceCode: string, body: { studentName: string; parentName: string; phoneNumber: string; address?: string }): Observable<PublicRegistration> {
    return this.request(this.http.post<ApiResponse<PublicRegistration>>(`${this.base}/public/${encodeURIComponent(siteSlug)}/${entranceCode}/register`, body));
  }
  lookup(siteSlug: string, body: { rollNo: string; phoneNumber: string }): Observable<PublicCandidate> {
    return this.request(this.http.post<ApiResponse<PublicCandidate>>(`${this.base}/public/${encodeURIComponent(siteSlug)}/lookup`, body));
  }

  saveCandidates(accessToken: string, code: string, candidates: ApiEntranceCandidate[]): Observable<ApiEntrance> {
    return this.request(this.http.put<ApiResponse<ApiEntrance>>(`${this.base}/${code}/candidates`, { candidates }, { headers: this.headers(accessToken) }));
  }
}
