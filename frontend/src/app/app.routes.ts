import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.RegisterComponent),
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/admin-dashboard/admin-dashboard').then((m) => m.AdminDashboardComponent),
    canActivate: [authGuard],
  },
  { path: 'home', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'courses',
    loadComponent: () => import('./features/courses/courses').then((m) => m.CoursesComponent),
    canActivate: [authGuard],
  },
  {
    path: 'departments',
    loadComponent: () =>
      import('./features/departments/departments').then((m) => m.DepartmentsComponent),
    canActivate: [authGuard],
  },
  {
    path: 'students',
    loadComponent: () => import('./features/students/students').then((m) => m.StudentsComponent),
    canActivate: [authGuard],
  },
  { path: '**', redirectTo: 'dashboard' },
];
