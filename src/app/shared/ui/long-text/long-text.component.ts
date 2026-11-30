import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, Inject, Input, NgZone, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';

/**
 * Table text that may be long (descriptions, messages, addresses, remarks): shows up to `lines` lines, the full text on
 * hover, and a "View" link that opens it in a small popup — only when it is actually cut off.
 */
@Component({
  selector: 'app-long-text',
  template: `<span #box class="lt-text" [style.-webkit-line-clamp]="lines" [style.max-width]="maxWidth" [matTooltip]="overflowing ? text : ''" matTooltipClass="lt-tooltip">{{ text || empty }}</span><button *ngIf="overflowing" type="button" class="lt-view" (click)="view($event)">View</button>`,
  styles: [`:host{display:block;min-width:0}
    .lt-text{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;white-space:normal;line-height:1.45}
    .lt-view{border:0;background:none;padding:2px 0 0;font-size:12px;font-weight:600;color:var(--mm-brand-strong,#2f52da);cursor:pointer}
    .lt-view:hover{text-decoration:underline}`]
})
export class LongTextComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() text: string | number | null | undefined = '';
  /** Heading of the popup (e.g. the column name). */
  @Input() title = 'Details';
  @Input() lines = 2;
  @Input() maxWidth = '320px';
  @Input() empty = '—';
  @ViewChild('box') private box?: ElementRef<HTMLElement>;
  overflowing = false;
  private observer?: ResizeObserver;

  constructor(private dialog: MatDialog, private cdr: ChangeDetectorRef, private zone: NgZone) {}

  ngAfterViewInit(): void {
    if (typeof ResizeObserver !== 'undefined' && this.box) {
      this.zone.runOutsideAngular(() => { this.observer = new ResizeObserver(() => this.measure()); this.observer.observe(this.box!.nativeElement); });
    }
    this.measure();
  }
  ngOnChanges(): void { requestAnimationFrame(() => this.measure()); }
  ngOnDestroy(): void { this.observer?.disconnect(); }

  private measure(): void {
    const el = this.box?.nativeElement;
    if (!el) return;
    const over = el.scrollHeight > el.clientHeight + 1;
    if (over !== this.overflowing) this.zone.run(() => { this.overflowing = over; this.cdr.markForCheck(); });
  }

  view(event: Event): void {
    event.stopPropagation();
    this.dialog.open(LongTextDialogComponent, { width: '520px', maxWidth: 'calc(100vw - 24px)', data: { title: this.title, text: String(this.text ?? '') } });
  }
}

@Component({
  selector: 'app-long-text-dialog',
  template: `<h2 mat-dialog-title>{{ data.title }}</h2><mat-dialog-content><p class="lt-full">{{ data.text }}</p></mat-dialog-content><mat-dialog-actions align="end"><button mat-button (click)="copy()"><mat-icon>content_copy</mat-icon>Copy</button><button mat-flat-button color="primary" mat-dialog-close>Close</button></mat-dialog-actions>`,
  styles: [`.lt-full{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.6;color:#344157;margin:0}`]
})
export class LongTextDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: { title: string; text: string }) {}
  copy(): void { navigator.clipboard?.writeText(this.data.text); }
}
