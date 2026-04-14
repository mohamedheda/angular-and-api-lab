import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize } from 'rxjs';
import { CourseListItem } from '../../../core/models/course.models';
import { DepartmentSummary } from '../../../core/models/department.models';
import { CourseService } from '../../../core/services/course.service';
import { DepartmentService } from '../../../core/services/department.service';
import { parseHttpErrorMessages } from '../../../core/utils/http-error';
import { toIdList } from '../../../core/utils/id-list.util';

@Component({
  selector: 'app-department-add-courses-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './department-add-courses-modal.html',
  styleUrl: './department-add-courses-modal.scss',
})
export class DepartmentAddCoursesModalComponent implements OnInit {
  private readonly courseApi = inject(CourseService);
  private readonly deptApi = inject(DepartmentService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly dept = input.required<DepartmentSummary>();
  readonly closed = output<void>();
  readonly saved = output<void>();

  protected readonly courses = signal<CourseListItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly errorMessages = signal<string[]>([]);
  protected readonly selectedIds = this.fb.nonNullable.control<number[]>([]);

  ngOnInit(): void {
    this.courseApi
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.errorMessages.set(parseHttpErrorMessages(err));
          return EMPTY;
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe((rows) => this.courses.set(rows));
  }

  protected submit(): void {
    const courseIds = toIdList(this.selectedIds.getRawValue());
    if (!courseIds.length) {
      this.errorMessages.set(['Select one or more courses to add.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.deptApi
      .addCourses(this.dept().deptId, { courseIds })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.saved.emit();
          this.closed.emit();
        },
        error: (err: unknown) =>
          this.errorMessages.set(
            Array.isArray(err) ? err : parseHttpErrorMessages(err),
          ),
      });
  }

  protected dismiss(): void {
    this.closed.emit();
  }
}
