import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CourseDetail, CourseListItem } from '../../core/models/course.models';
import { CourseService } from '../../core/services/course.service';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
})
export class CoursesComponent implements OnInit {
  private readonly courseApi = inject(CourseService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly courses = signal<CourseListItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessages = signal<string[]>([]);

  protected readonly viewingId = signal<number | null>(null);
  protected readonly detail = signal<CourseDetail | null>(null);
  protected readonly detailLoading = signal(false);

  protected readonly editingId = signal<number | null>(null);
  protected readonly showCreate = signal(false);

  protected readonly createForm = this.fb.nonNullable.group({
    crsId: [0, [Validators.required, Validators.min(1)]],
    crsName: ['', Validators.required],
    crsDuration: [0, [Validators.required, Validators.min(1)]],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    crsId: [0, [Validators.required, Validators.min(1)]],
    crsName: ['', Validators.required],
    crsDuration: [0, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.loadCourses();
  }

  protected loadCourses(): void {
    this.errorMessages.set([]);
    this.loading.set(true);
    this.courseApi
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (rows) => this.courses.set(rows),
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.clearView();
    this.showCreate.set(true);
  }

  protected cancelCreate(): void {
    this.showCreate.set(false);
    this.createForm.reset({ crsId: 0, crsName: '', crsDuration: 0 });
  }

  protected viewCourse(id: number): void {
    this.editingId.set(null);
    this.showCreate.set(false);
    this.viewingId.set(id);
    this.loadDetail(id);
  }

  protected clearView(): void {
    this.viewingId.set(null);
    this.detail.set(null);
  }

  private loadDetail(id: number): void {
    this.detailLoading.set(true);
    this.detail.set(null);
    this.courseApi
      .getById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (c) => this.detail.set(c),
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected startEdit(c: CourseListItem): void {
    this.showCreate.set(false);
    this.viewingId.set(null);
    this.detail.set(null);
    this.editingId.set(c.crsId);
    this.editForm.patchValue({
      crsId: c.crsId,
      crsName: c.crsName,
      crsDuration: c.crsDuration,
    });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected submitCreate(): void {
    this.errorMessages.set([]);
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }
    const raw = this.createForm.getRawValue();
    this.busy.set(true);
    this.courseApi
      .create({ ...raw, topId: 0 })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelCreate();
          this.loadCourses();
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected submitEdit(): void {
    this.errorMessages.set([]);
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const id = this.editingId();
    if (id == null) {
      return;
    }
    const raw = this.editForm.getRawValue();
    const existing = this.courses().find((x) => x.crsId === id);
    this.busy.set(true);
    this.courseApi
      .update(id, { ...raw, topId: existing?.topId ?? 0 })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.loadCourses();
          if (this.viewingId() === id) {
            this.loadDetail(id);
          }
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected deleteCourse(c: CourseListItem): void {
    if (!confirm(`Delete course “${c.crsName}” (${c.crsId})?`)) {
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.courseApi
      .delete(c.crsId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          if (this.viewingId() === c.crsId) {
            this.clearView();
          }
          if (this.editingId() === c.crsId) {
            this.cancelEdit();
          }
          this.loadCourses();
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected enroll(c: CourseListItem): void {
    this.busy.set(true);
    this.errorMessages.set([]);
    this.courseApi
      .enroll(c.crsId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          if (this.viewingId() === c.crsId) {
            this.loadDetail(c.crsId);
          }
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }
}
