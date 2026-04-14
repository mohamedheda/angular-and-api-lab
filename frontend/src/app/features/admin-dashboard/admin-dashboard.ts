import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize, forkJoin, of, startWith, switchMap } from 'rxjs';
import { CourseListItem } from '../../core/models/course.models';
import { DepartmentSummary } from '../../core/models/department.models';
import { Student } from '../../core/models/student.models';
import { CourseService } from '../../core/services/course.service';
import { DepartmentService } from '../../core/services/department.service';
import { StudentService } from '../../core/services/student.service';
import { parseHttpErrorMessages } from '../../core/utils/http-error';
import { toIdList } from '../../core/utils/id-list.util';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly courseApi = inject(CourseService);
  private readonly deptApi = inject(DepartmentService);
  private readonly studentApi = inject(StudentService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly departments = signal<DepartmentSummary[]>([]);
  /** All courses — used for “add to department” and student enroll/unenroll */
  protected readonly allCourses = signal<CourseListItem[]>([]);
  /** Courses currently linked to the selected department — “remove from department” only */
  protected readonly deptLinkedCourses = signal<CourseListItem[]>([]);
  protected readonly deptCoursesLoading = signal(false);
  protected readonly students = signal<Student[]>([]);
  protected readonly loading = signal(true);
  private initialFetchDone = false;
  protected readonly busy = signal(false);
  protected readonly errorMessages = signal<string[]>([]);
  protected readonly statusMessage = signal<string | null>(null);

  protected readonly deptId = this.fb.nonNullable.control<number | null>(null);
  protected readonly deptAddCourseIds = this.fb.nonNullable.control<number[]>([]);
  protected readonly deptRemoveCourseIds = this.fb.nonNullable.control<number[]>([]);

  protected readonly studentId = this.fb.nonNullable.control<number | null>(null);
  protected readonly studentAddCourseIds = this.fb.nonNullable.control<number[]>([]);
  protected readonly studentRemoveCourseIds = this.fb.nonNullable.control<number[]>([]);

  ngOnInit(): void {
    this.loadAll();
    this.deptId.valueChanges
      .pipe(
        startWith(this.deptId.value),
        switchMap((id: number | null) => {
          this.deptRemoveCourseIds.setValue([]);
          if (id == null) {
            this.deptLinkedCourses.set([]);
            this.deptCoursesLoading.set(false);
            return of([] as CourseListItem[]);
          }
          this.deptCoursesLoading.set(true);
          return this.deptApi.getCoursesForDepartment(id).pipe(
            catchError((err) => {
              this.errorMessages.set(parseHttpErrorMessages(err));
              return of([] as CourseListItem[]);
            }),
            finalize(() => this.deptCoursesLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => this.deptLinkedCourses.set(rows));
  }

  private refreshDeptLinkedCourses(): void {
    const id = this.deptId.value;
    if (id == null) {
      this.deptLinkedCourses.set([]);
      return;
    }
    this.deptCoursesLoading.set(true);
    this.deptApi
      .getCoursesForDepartment(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.errorMessages.set(parseHttpErrorMessages(err));
          return of([] as CourseListItem[]);
        }),
        finalize(() => this.deptCoursesLoading.set(false)),
      )
      .subscribe((rows) => this.deptLinkedCourses.set(rows));
  }

  protected loadAll(): void {
    this.errorMessages.set([]);
    if (!this.initialFetchDone) {
      this.loading.set(true);
    }
    forkJoin({
      departments: this.deptApi.getAll(),
      courses: this.courseApi.getAll(),
      students: this.studentApi.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.errorMessages.set(parseHttpErrorMessages(err));
          return EMPTY;
        }),
        finalize(() => {
          this.loading.set(false);
          this.initialFetchDone = true;
        }),
      )
      .subscribe({
        next: ({ departments, courses, students }) => {
          this.departments.set(departments);
          this.allCourses.set(courses);
          this.students.set(students);
        },
      });
  }

  protected applyDeptAddCourses(): void {
    const deptId = this.deptId.value;
    if (deptId == null) {
      this.errorMessages.set(['Select a department first.']);
      return;
    }
    const courseIds = toIdList(this.deptAddCourseIds.getRawValue());
    if (!courseIds.length) {
      this.errorMessages.set(['Select one or more courses to add to the department.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.statusMessage.set(null);
    this.deptApi
      .addCourses(deptId, { courseIds })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.deptAddCourseIds.setValue([]);
          this.statusMessage.set('Courses added to department.');
          this.loadAll();
          this.refreshDeptLinkedCourses();
        },
        error: (err: unknown) =>
          this.errorMessages.set(
            Array.isArray(err) ? err : parseHttpErrorMessages(err),
          ),
      });
  }

  protected applyDeptRemoveCourses(): void {
    const deptId = this.deptId.value;
    if (deptId == null) {
      this.errorMessages.set(['Select a department first.']);
      return;
    }
    const courseIds = toIdList(this.deptRemoveCourseIds.getRawValue());
    if (!courseIds.length) {
      this.errorMessages.set(['Select one or more courses to remove from the department.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.statusMessage.set(null);
    this.deptApi
      .removeCourses(deptId, { courseIds })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.deptRemoveCourseIds.setValue([]);
          this.statusMessage.set('Courses removed from department.');
          this.loadAll();
          this.refreshDeptLinkedCourses();
        },
        error: (err: unknown) =>
          this.errorMessages.set(
            Array.isArray(err) ? err : parseHttpErrorMessages(err),
          ),
      });
  }

  protected applyStudentAddCourses(): void {
    const stId = this.studentId.value;
    if (stId == null) {
      this.errorMessages.set(['Select a student first.']);
      return;
    }
    const courseIds = toIdList(this.studentAddCourseIds.getRawValue());
    if (!courseIds.length) {
      this.errorMessages.set(['Select one or more courses to assign to the student.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.statusMessage.set(null);
    forkJoin(
      courseIds.map((crsId) => this.courseApi.enroll(crsId, { stId })),
    )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.studentAddCourseIds.setValue([]);
          this.statusMessage.set('Student enrolled in selected courses.');
          this.loadAll();
        },
        error: (err: unknown) =>
          this.errorMessages.set(
            Array.isArray(err) ? err : parseHttpErrorMessages(err),
          ),
      });
  }

  protected applyStudentRemoveCourses(): void {
    const stId = this.studentId.value;
    if (stId == null) {
      this.errorMessages.set(['Select a student first.']);
      return;
    }
    const courseIds = toIdList(this.studentRemoveCourseIds.getRawValue());
    if (!courseIds.length) {
      this.errorMessages.set(['Select one or more courses to remove from the student.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.statusMessage.set(null);
    forkJoin(courseIds.map((crsId) => this.courseApi.unenrollStudent(crsId, stId)))
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.studentRemoveCourseIds.setValue([]);
          this.statusMessage.set('Student removed from selected courses.');
          this.loadAll();
        },
        error: (err: unknown) =>
          this.errorMessages.set(
            Array.isArray(err) ? err : parseHttpErrorMessages(err),
          ),
      });
  }
}
