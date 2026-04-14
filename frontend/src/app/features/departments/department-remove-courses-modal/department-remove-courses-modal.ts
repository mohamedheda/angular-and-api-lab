import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize } from 'rxjs';
import { CourseListItem } from '../../../core/models/course.models';
import { DepartmentSummary } from '../../../core/models/department.models';
import { DepartmentService } from '../../../core/services/department.service';
import { parseHttpErrorMessages } from '../../../core/utils/http-error';
import { toIdList } from '../../../core/utils/id-list.util';

@Component({
  selector: 'app-department-remove-courses-modal',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './department-remove-courses-modal.html',
  styleUrl: './department-remove-courses-modal.scss',
})
export class DepartmentRemoveCoursesModalComponent implements OnInit {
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
    this.deptApi
      .getCoursesForDepartment(this.dept().deptId)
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
      this.errorMessages.set(['Select one or more courses to remove from this department.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.deptApi
      .removeCourses(this.dept().deptId, { courseIds })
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
