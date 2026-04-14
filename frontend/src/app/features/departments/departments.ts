import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, EMPTY, finalize } from 'rxjs';
import { DepartmentSummary, DepartmentUpsertPayload } from '../../core/models/department.models';
import { Student } from '../../core/models/student.models';
import { DepartmentService } from '../../core/services/department.service';
import { StudentService } from '../../core/services/student.service';
import { parseHttpErrorMessages } from '../../core/utils/http-error';
import { toIdList } from '../../core/utils/id-list.util';
import { DepartmentAddCoursesModalComponent } from './department-add-courses-modal/department-add-courses-modal';
import { DepartmentRemoveCoursesModalComponent } from './department-remove-courses-modal/department-remove-courses-modal';

@Component({
  selector: 'app-departments',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    DepartmentAddCoursesModalComponent,
    DepartmentRemoveCoursesModalComponent,
  ],
  templateUrl: './departments.html',
  styleUrl: './departments.scss',
})
export class DepartmentsComponent implements OnInit {
  private readonly deptApi = inject(DepartmentService);
  private readonly studentApi = inject(StudentService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly departments = signal<DepartmentSummary[]>([]);
  protected readonly allStudents = signal<Student[]>([]);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessages = signal<string[]>([]);

  protected readonly viewingId = signal<number | null>(null);
  protected readonly detail = signal<DepartmentSummary | null>(null);
  protected readonly detailLoading = signal(false);

  protected readonly editingId = signal<number | null>(null);
  protected readonly showCreate = signal(false);

  protected readonly addCoursesDept = signal<DepartmentSummary | null>(null);
  protected readonly removeCoursesDept = signal<DepartmentSummary | null>(null);

  /** Students not currently assigned to the viewed department */
  protected readonly studentsForAdd = computed(() => {
    const vid = this.viewingId();
    const all = this.allStudents();
    if (vid == null) {
      return [];
    }
    return all.filter((s) => s.deptId != vid);
  });

  /** Students assigned to the viewed department */
  protected readonly studentsForRemove = computed(() => {
    const vid = this.viewingId();
    const all = this.allStudents();
    if (vid == null) {
      return [];
    }
    return all.filter((s) => s.deptId == vid);
  });

  protected readonly createForm = this.fb.nonNullable.group({
    deptId: [0, [Validators.required, Validators.min(1)]],
    deptName: ['', Validators.required],
    deptDesc: ['', Validators.required],
    deptLocation: ['', Validators.required],
    deptManager: [''],
    managerHiredate: [''],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    deptId: [0, [Validators.required, Validators.min(1)]],
    deptName: ['', Validators.required],
    deptDesc: ['', Validators.required],
    deptLocation: ['', Validators.required],
    deptManager: [''],
    managerHiredate: [''],
  });

  protected readonly addStudentIds = this.fb.nonNullable.control<number[]>([]);
  protected readonly removeStudentIds = this.fb.nonNullable.control<number[]>([]);

  ngOnInit(): void {
    this.loadDepartments();
    this.loadStudents();
  }

  protected loadStudents(): void {
    this.studentApi
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        catchError((err) => {
          this.errorMessages.set(parseHttpErrorMessages(err));
          return EMPTY;
        }),
      )
      .subscribe({
        next: (students) => this.allStudents.set(students),
      });
  }

  protected loadDepartments(): void {
    this.errorMessages.set([]);
    this.loading.set(true);
    this.deptApi
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (rows) => this.departments.set(rows),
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
    this.createForm.reset({
      deptId: 0,
      deptName: '',
      deptDesc: '',
      deptLocation: '',
      deptManager: '',
      managerHiredate: '',
    });
  }

  protected viewDepartment(id: number): void {
    this.editingId.set(null);
    this.showCreate.set(false);
    this.viewingId.set(id);
    this.loadDetail(id);
    this.loadStudents();
  }

  protected clearView(): void {
    this.viewingId.set(null);
    this.detail.set(null);
    this.addStudentIds.setValue([]);
    this.removeStudentIds.setValue([]);
  }

  protected openAddCoursesModal(d: DepartmentSummary): void {
    this.removeCoursesDept.set(null);
    this.addCoursesDept.set(d);
  }

  protected openRemoveCoursesModal(d: DepartmentSummary): void {
    this.addCoursesDept.set(null);
    this.removeCoursesDept.set(d);
  }

  protected onAddCoursesModalClosed(): void {
    this.addCoursesDept.set(null);
  }

  protected onRemoveCoursesModalClosed(): void {
    this.removeCoursesDept.set(null);
  }

  protected onDepartmentCoursesSaved(): void {
    this.loadDepartments();
    const vid = this.viewingId();
    if (vid != null) {
      this.loadDetail(vid);
    }
    this.loadStudents();
  }

  private loadDetail(id: number): void {
    this.detailLoading.set(true);
    this.detail.set(null);
    this.deptApi
      .getById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailLoading.set(false)),
      )
      .subscribe({
        next: (d) => this.detail.set(d),
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected startEdit(d: DepartmentSummary): void {
    this.showCreate.set(false);
    this.viewingId.set(null);
    this.detail.set(null);
    this.editingId.set(d.deptId);
    this.editForm.patchValue({
      deptId: d.deptId,
      deptName: d.deptName,
      deptDesc: d.deptDesc,
      deptLocation: d.deptLocation,
      deptManager: '',
      managerHiredate: '',
    });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  private buildUpsertPayload(raw: {
    deptId: number;
    deptName: string;
    deptDesc: string;
    deptLocation: string;
    deptManager: string;
    managerHiredate: string;
  }): DepartmentUpsertPayload {
    const payload: DepartmentUpsertPayload = {
      deptId: raw.deptId,
      deptName: raw.deptName,
      deptDesc: raw.deptDesc,
      deptLocation: raw.deptLocation,
    };
    const dm = raw.deptManager?.trim();
    if (dm) {
      const n = Number(dm);
      payload.deptManager = Number.isNaN(n) ? dm : n;
    }
    if (raw.managerHiredate?.trim()) {
      payload.managerHiredate = raw.managerHiredate.trim();
    }
    return payload;
  }

  protected submitCreate(): void {
    this.errorMessages.set([]);
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }
    const raw = this.createForm.getRawValue();
    this.busy.set(true);
    this.deptApi
      .create(this.buildUpsertPayload(raw))
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelCreate();
          this.loadDepartments();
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
    this.busy.set(true);
    this.deptApi
      .update(id, this.buildUpsertPayload(raw))
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.loadDepartments();
          if (this.viewingId() === id) {
            this.loadDetail(id);
          }
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected deleteDepartment(d: DepartmentSummary): void {
    if (!confirm(`Delete department “${d.deptName}” (${d.deptId})?`)) {
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.deptApi
      .delete(d.deptId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          if (this.viewingId() === d.deptId) {
            this.clearView();
          }
          if (this.editingId() === d.deptId) {
            this.cancelEdit();
          }
          this.loadDepartments();
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected addStudentsToViewed(): void {
    const id = this.viewingId();
    if (id == null) {
      return;
    }
    const ids = toIdList(this.addStudentIds.getRawValue());
    if (!ids.length) {
      this.errorMessages.set(['Select one or more students to add.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.deptApi
      .addStudents(id, { stIds: ids })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.addStudentIds.setValue([]);
          this.loadDetail(id);
          this.loadDepartments();
          this.loadStudents();
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected removeStudentsFromViewed(): void {
    const id = this.viewingId();
    if (id == null) {
      return;
    }
    const ids = toIdList(this.removeStudentIds.getRawValue());
    if (!ids.length) {
      this.errorMessages.set(['Select one or more students to remove.']);
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.deptApi
      .removeStudents(id, { stIds: ids })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.removeStudentIds.setValue([]);
          this.loadDetail(id);
          this.loadDepartments();
          this.loadStudents();
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }
}
