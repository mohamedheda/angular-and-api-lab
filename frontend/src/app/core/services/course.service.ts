import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CourseCreatePayload,
  CourseDetail,
  CourseListItem,
  EnrollCoursePayload,
} from '../models/course.models';
import { parseHttpErrorMessages } from '../utils/http-error';

@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/Course`;

  getAll(): Observable<CourseListItem[]> {
    return this.http.get<CourseListItem[]>(this.base).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  getById(id: number): Observable<CourseDetail> {
    return this.http.get<CourseDetail>(`${this.base}/${id}`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  create(body: CourseCreatePayload): Observable<CourseListItem> {
    return this.http.post<CourseListItem>(this.base, body).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  update(id: number, body: CourseCreatePayload): Observable<CourseListItem> {
    return this.http.put<CourseListItem>(`${this.base}/${id}`, body).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  /**
   * POST enroll — `{}` for self-enroll; pass `{ stId }` when an admin assigns a student to the course.
   */
  enroll(courseId: number, body: EnrollCoursePayload = {}): Observable<void> {
    return this.http
      .post<void>(`${this.base}/${courseId}/enroll`, body, {
        headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
      })
      .pipe(catchError((err) => throwError(() => parseHttpErrorMessages(err))));
  }

  /**
   * Remove a student from a course. Default: POST .../unenroll with `{ stId }`.
   * Change the URL in this service if your API uses a different route.
   */
  unenrollStudent(courseId: number, stId: number): Observable<void> {
    return this.http
      .post<void>(
        `${this.base}/${courseId}/unenroll`,
        { stId },
        {
          headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
        },
      )
      .pipe(catchError((err) => throwError(() => parseHttpErrorMessages(err))));
  }
}
