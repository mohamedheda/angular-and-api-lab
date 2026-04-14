import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Student, StudentUpsertPayload } from '../models/student.models';
import { parseHttpErrorMessages } from '../utils/http-error';

@Injectable({ providedIn: 'root' })
export class StudentService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/Student`;
  private readonly allUrl = `${environment.apiUrl}/api/student/all`;

  getAll(): Observable<Student[]> {
    return this.http.get<Student[]>(this.allUrl).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  getById(id: number): Observable<Student> {
    return this.http.get<Student>(`${this.base}/${id}`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  create(body: StudentUpsertPayload): Observable<Student> {
    return this.http.post<Student>(this.base, body).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  update(id: number, body: StudentUpsertPayload): Observable<Student> {
    return this.http.put<Student>(`${this.base}/${id}`, body).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }
}
