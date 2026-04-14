import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CourseListItem } from '../models/course.models';
import {
  DepartmentCoursesMutationPayload,
  DepartmentStudentsMutationPayload,
  DepartmentSummary,
  DepartmentUpsertPayload,
} from '../models/department.models';
import { parseHttpErrorMessages } from '../utils/http-error';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/Department`;

  getAll(): Observable<DepartmentSummary[]> {
    return this.http.get<DepartmentSummary[]>(this.base).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  getById(id: number): Observable<DepartmentSummary> {
    return this.http.get<DepartmentSummary>(`${this.base}/${id}`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  /** GET /api/Department/{id}/courses — courses linked to this department only */
  getCoursesForDepartment(deptId: number): Observable<CourseListItem[]> {
    return this.http.get<CourseListItem[]>(`${this.base}/${deptId}/courses`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  create(body: DepartmentUpsertPayload): Observable<DepartmentSummary> {
    return this.http.post<DepartmentSummary>(this.base, body).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  update(id: number, body: DepartmentUpsertPayload): Observable<DepartmentSummary> {
    return this.http.put<DepartmentSummary>(`${this.base}/${id}`, body).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  addCourses(deptId: number, body: DepartmentCoursesMutationPayload): Observable<void> {
    return this.http
      .post<void>(`${this.base}/${deptId}/courses/add`, body, { observe: 'body' })
      .pipe(catchError((err) => throwError(() => parseHttpErrorMessages(err))));
  }

  removeCourses(deptId: number, body: DepartmentCoursesMutationPayload): Observable<void> {
    return this.http
      .post<void>(`${this.base}/${deptId}/courses/remove`, body, { observe: 'body' })
      .pipe(catchError((err) => throwError(() => parseHttpErrorMessages(err))));
  }

  addStudents(deptId: number, body: DepartmentStudentsMutationPayload): Observable<void> {
    return this.http
      .post<void>(`${this.base}/${deptId}/students/add`, body, { observe: 'body' })
      .pipe(catchError((err) => throwError(() => parseHttpErrorMessages(err))));
  }

  removeStudents(deptId: number, body: DepartmentStudentsMutationPayload): Observable<void> {
    return this.http
      .post<void>(`${this.base}/${deptId}/students/remove`, body, { observe: 'body' })
      .pipe(catchError((err) => throwError(() => parseHttpErrorMessages(err))));
  }
}
