import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HeaderComponent } from './header/header.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { MatModule } from '../appModules/mat.module';
import { BreadcrumbsComponent } from './ui/breadcrumbs/breadcrumbs.component';
import { StatCardComponent } from './ui/stat-card/stat-card.component';
import { StatusBadgeComponent } from './ui/status-badge/status-badge.component';
import { EmptyStateComponent } from './ui/empty-state/empty-state.component';
import { LoadingStateComponent } from './ui/loading-state/loading-state.component';
import { SearchToolbarComponent } from './ui/search-toolbar/search-toolbar.component';
import { DataTableComponent } from './ui/data-table/data-table.component';
import { FormFieldComponent } from './ui/form-field/form-field.component';
import { ConfirmationDialogComponent } from './ui/confirmation-dialog/confirmation-dialog.component';
import { ChangePasswordComponent } from './ui/change-password/change-password.component';
import { MultiSelectComponent } from './ui/multi-select/multi-select.component';
import { StackTableDirective } from './ui/stack-table.directive';
import { BottomNavComponent } from './ui/bottom-nav/bottom-nav.component';
import { ReceiptPreviewComponent } from './ui/receipt-preview/receipt-preview.component';
import { AdmitCardPrintComponent } from './ui/admit-card/admit-card-print.component';
import { MockPaperWorkspaceComponent } from './ui/mock-papers/mock-paper-workspace.component';
import { NotificationBellComponent } from './ui/notification-bell/notification-bell.component';

import { ProfilePhotoComponent } from './ui/profile-photo/profile-photo.component';
import { LongTextComponent, LongTextDialogComponent } from './ui/long-text/long-text.component';
const components = [ProfilePhotoComponent, LongTextComponent, LongTextDialogComponent, MockPaperWorkspaceComponent, ReceiptPreviewComponent, AdmitCardPrintComponent, HeaderComponent, SidebarComponent, BreadcrumbsComponent, StatCardComponent, StatusBadgeComponent, EmptyStateComponent, LoadingStateComponent, SearchToolbarComponent, DataTableComponent, FormFieldComponent, ConfirmationDialogComponent, ChangePasswordComponent, MultiSelectComponent, StackTableDirective, BottomNavComponent, NotificationBellComponent];
@NgModule({ declarations: components, imports: [CommonModule, RouterModule, MatModule, FormsModule, ReactiveFormsModule], exports: [CommonModule, RouterModule, MatModule, FormsModule, ReactiveFormsModule, ...components] })
export class SharedModule {}
