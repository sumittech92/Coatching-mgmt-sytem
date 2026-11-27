import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgChartsModule } from 'ng2-charts';
import { NgApexchartsModule } from 'ng-apexcharts';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatMenuModule } from '@angular/material/menu';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatBadgeModule } from '@angular/material/badge';
import { MatListModule } from '@angular/material/list';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatChipsModule } from '@angular/material/chips';
import { MatTabsModule } from '@angular/material/tabs';
import { MatRippleModule } from '@angular/material/core';
import { DateAdapter, MAT_DATE_LOCALE, MatNativeDateModule } from '@angular/material/core';
import { AppDateAdapter } from '../core/app-date-adapter';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS, MatFormFieldDefaultOptions } from '@angular/material/form-field';

/** Every field: outline box, label always above it (see material-modern.scss), hint / error space only when shown. */
const FIELD_DEFAULTS: MatFormFieldDefaultOptions = { appearance: 'outline', floatLabel: 'always', subscriptSizing: 'dynamic' };
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { NgxMaterialTimepickerModule } from 'ngx-material-timepicker';

const material = [NgChartsModule, MatButtonModule, MatButtonToggleModule, MatDividerModule, MatIconModule, MatTooltipModule, MatInputModule, MatSelectModule, MatToolbarModule, MatCardModule, MatFormFieldModule, MatMenuModule, MatGridListModule, MatBadgeModule, MatListModule, MatDialogModule, MatSidenavModule, MatExpansionModule, MatDatepickerModule, MatChipsModule, MatTabsModule, MatRippleModule, MatNativeDateModule, MatCheckboxModule, MatRadioModule, MatSlideToggleModule, MatTableModule, NgApexchartsModule, MatProgressBarModule, MatProgressSpinnerModule, MatPaginatorModule, MatSnackBarModule, NgxMaterialTimepickerModule];
@NgModule({
  imports: [CommonModule, ...material], exports: [...material],
  // Every datepicker shows and reads DD/MM/YYYY.
  providers: [{ provide: MAT_DATE_LOCALE, useValue: 'en-GB' }, { provide: DateAdapter, useClass: AppDateAdapter }, { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: FIELD_DEFAULTS }]
})
export class MatModule {}
