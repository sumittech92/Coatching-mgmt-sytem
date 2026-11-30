import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { ApiApplicant, ApiCandidateResult, ApiEntrance, ApiEntranceCandidate, CANDIDATE_RESULT_LABELS, EntranceApiService } from '../../core/entrance-api.service';
import { MockAuthService } from '../../core/mock-auth.service';
import { ToastService } from '../../core/toast.service';
import { normalizeMobile } from '../../core/app-validators';

interface CandidateRow { rollNo: string | null; enquiryCode: string | null; studentName: string; parentName: string; phoneNumber: string; marks: number | null; remarks: string; source: 'office' | 'website'; }

/** Candidates of one entrance test: add applicants from Admissions (same class) or by hand, enter marks, see the result. */
@Component({ selector: 'app-entrance-candidates-dialog', templateUrl: './entrance-candidates-dialog.component.html', styleUrls: ['./entrance-candidates-dialog.component.scss'] })
export class EntranceCandidatesDialogComponent implements OnInit {
  rows: CandidateRow[];
  applicants: ApiApplicant[] = [];
  applicantCode = '';
  loadingApplicants = false;
  saving = false;
  readonly resultLabels = CANDIDATE_RESULT_LABELS;

  constructor(@Inject(MAT_DIALOG_DATA) public test: ApiEntrance, private ref: MatDialogRef<EntranceCandidatesDialogComponent, ApiEntrance>, private api: EntranceApiService, private auth: MockAuthService, private toast: ToastService, private router: Router) {
    this.rows = test.candidates.map(candidate => ({ rollNo: candidate.rollNo || null, enquiryCode: candidate.enquiryCode, studentName: candidate.studentName, parentName: candidate.parentName || '', phoneNumber: candidate.phoneNumber || '', marks: candidate.marks, remarks: candidate.remarks || '', source: candidate.source || 'office' }));
  }

  ngOnInit(): void {
    const token = this.auth.token;
    if (!token) return;
    this.loadingApplicants = true;
    this.api.applicants(token, this.test.className).subscribe({
      next: list => { this.loadingApplicants = false; this.applicants = list; },
      error: () => this.loadingApplicants = false
    });
  }

  /** Applicants of this class not added yet. */
  get available(): ApiApplicant[] { return this.applicants.filter(item => !this.rows.some(row => row.enquiryCode === item.enquiryCode)); }
  get qualified(): number { return this.rows.filter(row => this.result(row) === 'qualified').length; }
  get marked(): number { return this.rows.filter(row => row.marks !== null && row.marks !== undefined && String(row.marks) !== '').length; }

  get school(): boolean { return this.test.workType !== 'coaching'; }
  /** Live rank by marks (ties share a rank); blank until marks are entered. */
  rank(row: CandidateRow): number | null {
    if (!this.hasMarks(row)) return null;
    const scores = this.rows.filter(item => this.hasMarks(item)).map(item => Number(item.marks)).sort((a, b) => b - a);
    return scores.indexOf(Number(row.marks)) + 1;
  }
  private hasMarks(row: CandidateRow): boolean { return row.marks !== null && row.marks !== undefined && String(row.marks) !== ''; }
  result(row: CandidateRow): ApiCandidateResult {
    if (row.marks === null || row.marks === undefined || String(row.marks) === '') return 'pending';
    return Number(row.marks) >= this.test.passMarks ? 'qualified' : 'notQualified';
  }
  addApplicant(): void {
    const applicant = this.available.find(item => item.enquiryCode === this.applicantCode);
    if (!applicant) return;
    this.rows.push({ rollNo: null, enquiryCode: applicant.enquiryCode, studentName: applicant.studentName, parentName: applicant.parentName || '', phoneNumber: normalizeMobile(applicant.phoneNumber || '').slice(-10), marks: null, remarks: '', source: 'office' });
    this.applicantCode = '';
  }
  addAll(): void { this.available.forEach(item => { this.applicantCode = item.enquiryCode; this.addApplicant(); }); }
  addManual(): void { this.rows.push({ rollNo: null, enquiryCode: null, studentName: '', parentName: '', phoneNumber: '', marks: null, remarks: '', source: 'office' }); }
  remove(index: number): void { this.rows.splice(index, 1); }

  /** First problem with the list, or '' when it can be saved. */
  private problem(): string {
    for (const [index, row] of this.rows.entries()) {
      const name = row.studentName.trim() || `Row ${index + 1}`;
      if (!row.studentName.trim()) return `Enter the student name in row ${index + 1}.`;
      if (row.phoneNumber && !/^\d{10}$/.test(normalizeMobile(row.phoneNumber))) return `${name}: enter a valid 10-digit mobile number.`;
      const marks = row.marks;
      if (marks !== null && marks !== undefined && String(marks) !== '' && (Number(marks) < 0 || Number(marks) > this.test.maxMarks || Number.isNaN(Number(marks)))) return `${name}: marks must be between 0 and ${this.test.maxMarks}.`;
    }
    return '';
  }

  /**
   * WhatsApp to the parent: the admit card details before results, the result once marks are in. Includes the website
   * page where they can check the admit card / result with roll no. + mobile.
   */
  share(row: CandidateRow): void {
    const phone = normalizeMobile(row.phoneNumber || '');
    if (!/^\d{10}$/.test(phone)) { this.toast.info('Add a 10-digit mobile number for this candidate first.'); return; }
    if (!row.rollNo) { this.toast.info('Save the list first so the candidate gets a roll number.'); return; }
    const when = `${new Date(this.test.date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}${this.test.startTime ? ', ' + this.test.startTime : ''}`;
    const link = this.auth.user?.siteSlug ? `\nAdmit card${this.test.resultsPublished ? ' & result' : ''}: ${location.origin}/site/${this.auth.user.siteSlug}/admission (roll no. + this mobile number)` : '';
    const result = this.result(row);
    const text = result === 'pending'
      ? `Dear ${row.parentName || 'Parent'}, ${row.studentName} is registered for ${this.test.name} (${this.test.className}).\nRoll no.: ${row.rollNo}\nDate: ${when}${this.test.venue ? '\nVenue: ' + this.test.venue : ''}${this.test.instructions ? '\nInstructions: ' + this.test.instructions : ''}${link}`
      : `Dear ${row.parentName || 'Parent'}, result of ${this.test.name} (${this.test.className}) for ${row.studentName} (roll no. ${row.rollNo}): ${row.marks} / ${this.test.maxMarks} · ${this.resultLabels[result]}${this.rank(row) ? ' · Rank ' + this.rank(row) : ''}.${result === 'qualified' ? ' Please visit the office to complete the admission.' : ''}${link}`;
    window.open(`https://wa.me/91${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }
  /** Qualified candidate → Add student form, pre-filled. */
  admit(row: CandidateRow): void {
    this.ref.close();
    this.router.navigate(['/client/students/add'], { queryParams: { name: row.studentName, parent: row.parentName || null, phone: normalizeMobile(row.phoneNumber || '') || null, class: this.test.className } });
  }

  save(): void {
    const token = this.auth.token;
    const problem = this.problem();
    if (problem) { this.toast.error(problem); return; }
    if (!token || this.saving) return;
    const candidates: ApiEntranceCandidate[] = this.rows.map(row => ({
      rollNo: row.rollNo,
      enquiryCode: row.enquiryCode, studentName: row.studentName.trim(), parentName: row.parentName.trim() || null,
      phoneNumber: row.phoneNumber ? normalizeMobile(row.phoneNumber) : null,
      marks: row.marks === null || row.marks === undefined || String(row.marks) === '' ? null : Number(row.marks), remarks: row.remarks.trim() || null,
      source: row.source
    }));
    this.saving = true;
    this.api.saveCandidates(token, this.test.entranceCode, candidates).subscribe({
      next: saved => { this.saving = false; this.ref.close(saved); },
      error: (error: Error) => { this.saving = false; this.toast.error(error.message); }
    });
  }
}
