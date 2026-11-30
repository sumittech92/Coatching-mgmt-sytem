import { Component, Input, OnChanges } from '@angular/core';
import { ApiEntrance, CANDIDATE_RESULT_LABELS, EntranceApiService, PublicCandidate, PublicEntranceTest, PublicRegistration } from '../core/entrance-api.service';
import { ToastService } from '../core/toast.service';
import { normalizeMobile } from '../core/app-validators';
import { BatchApiService } from '../core/batch-api.service';
import { dayLabel } from '../core/api-client';
import { printAdmitSlips } from '../client/operations/entrance-print';

/**
 * Institute website, Admission page: entrance tests open for online registration (parents register their child and get
 * a roll number) and "Check admit card / result" with roll no. + the mobile used at registration.
 */
@Component({ selector: 'app-entrance-public', templateUrl: './entrance-public.component.html', styleUrls: ['./entrance-public.component.scss'] })
export class EntrancePublicComponent implements OnChanges {
  /** Real website address; null on demo websites (nothing to show). */
  @Input() siteSlug: string | null = null;
  @Input() institution = '';
  @Input() logo: string | null = null;
  @Input() school = true;

  tests: PublicEntranceTest[] = [];
  loaded = false;
  /** Test whose registration form is open. */
  open: PublicEntranceTest | null = null;
  form = { studentName: '', parentName: '', phoneNumber: '', address: '' };
  sending = false;
  registered: PublicRegistration | null = null;
  error = '';

  lookupForm = { rollNo: '', phoneNumber: '' };
  lookingUp = false;
  found: PublicCandidate | null = null;
  lookupError = '';
  readonly resultLabels = CANDIDATE_RESULT_LABELS;

  constructor(private api: EntranceApiService, private toast: ToastService) {}

  ngOnChanges(): void {
    if (!this.siteSlug) { this.tests = []; this.loaded = true; return; }
    this.api.openTests(this.siteSlug).subscribe({ next: tests => { this.tests = tests; this.loaded = true; }, error: () => { this.tests = []; this.loaded = true; } });
  }

  when(test: PublicEntranceTest): string { return `${dayLabel(test.date)}${test.startTime ? ' · ' + BatchApiService.clock(test.startTime) + (test.endTime ? ' – ' + BatchApiService.clock(test.endTime) : '') : ''}`; }

  start(test: PublicEntranceTest): void { this.open = test; this.registered = null; this.error = ''; this.form = { studentName: '', parentName: '', phoneNumber: '', address: '' }; }

  register(): void {
    if (!this.open || !this.siteSlug || this.sending) return;
    const phone = normalizeMobile(this.form.phoneNumber);
    const name = this.form.studentName.trim(), parent = this.form.parentName.trim();
    this.error = !name ? 'Enter the student’s name.' : !parent ? 'Enter the parent / guardian name.' : !/^[6-9]\d{9}$/.test(phone) ? 'Enter a valid 10-digit mobile number.' : '';
    if (this.error) return;
    this.sending = true;
    this.api.register(this.siteSlug, this.open.entranceCode, { studentName: name, parentName: parent, phoneNumber: phone, ...(this.form.address.trim() ? { address: this.form.address.trim() } : {}) }).subscribe({
      next: result => { this.sending = false; this.registered = result; this.lookupForm = { rollNo: result.rollNo, phoneNumber: phone }; },
      error: (error: Error) => { this.sending = false; this.error = error.message; }
    });
  }

  lookup(): void {
    if (!this.siteSlug || this.lookingUp) return;
    const phone = normalizeMobile(this.lookupForm.phoneNumber), roll = this.lookupForm.rollNo.trim().toUpperCase();
    this.lookupError = !roll ? 'Enter the roll number.' : !/^\d{10}$/.test(phone) ? 'Enter the 10-digit mobile number used at registration.' : '';
    if (this.lookupError) return;
    this.lookingUp = true;
    this.api.lookup(this.siteSlug, { rollNo: roll, phoneNumber: phone }).subscribe({
      next: found => { this.lookingUp = false; this.found = found; },
      error: (error: Error) => { this.lookingUp = false; this.found = null; this.lookupError = error.message; }
    });
  }

  /** Same admit slip the office prints. */
  printAdmit(candidate: { rollNo: string; studentName: string; parentName?: string | null }, test: PublicEntranceTest, phone: string): void {
    const entrance = { ...test, passMarks: 0, cancelled: false, workType: this.school ? 'school' : 'coaching',
      candidates: [{ rollNo: candidate.rollNo, studentName: candidate.studentName, parentName: candidate.parentName ?? null, phoneNumber: phone, enquiryCode: null, marks: null, remarks: null }] } as unknown as ApiEntrance;
    printAdmitSlips(entrance, this.institution, this.logo);
  }
}
