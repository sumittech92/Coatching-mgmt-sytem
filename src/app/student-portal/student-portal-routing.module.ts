import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StudentPortalComponent } from './student-portal.component';
import { RoleAccessGuard } from '../core/role-access.guard';
const portalAccess = [RoleAccessGuard];
const portalRoles = { roles: ['Student', 'Parent'] };
const studentOnly = { roles: ['Student'] };
/** A page of the portal: no component of its own, so the shell below stays alive (and keeps its data) between pages. */
const page = (path: string, data: { roles: string[] }) => ({ path, canActivate: portalAccess, data, children: [] });
/**
 * One StudentPortalComponent for the whole portal. Before, every page had its own route to the component, so each
 * menu click destroyed and re-created it and every portal API was called again.
 */
const routes: Routes = [{
  path: '', component: StudentPortalComponent, children: [
    { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    page('dashboard', portalRoles),
    page('profile', portalRoles),
    page('family', { roles: ['Parent'] }),
    page('attendance', portalRoles),
    page('fees', portalRoles),
    page('results', portalRoles),
    page('materials', studentOnly),
    page('library', studentOnly),
    page('notices', portalRoles),
    // Parent menu only: school / institute updates feed.
    page('updates', { roles: ['Parent'] }),
    // Coaching student
    page('batch', studentOnly),
    page('tests', studentOnly),
    // School student
    page('class', studentOnly),
    page('subjects', studentOnly),
    page('timetable', studentOnly),
    page('homework', studentOnly),
    page('exams', studentOnly),
    // Both workspaces
    page('assignments', studentOnly),
    page('live-classes', studentOnly),
    // School students in Classes 9–12
    page('mock-papers', studentOnly)
  ]
}];
@NgModule({imports:[RouterModule.forChild(routes)],exports:[RouterModule]}) export class StudentPortalRoutingModule {}
