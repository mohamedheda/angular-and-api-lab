import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Student } from '../../core/models/student.models';
import { StudentService } from '../../core/services/student.service';

@Component({
  selector: 'app-students',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './students.html',
  styleUrl: './students.scss',
})
export class StudentsComponent implements OnInit {
  private readonly studentApi = inject(StudentService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly students = signal<Student[]>([]);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessages = signal<string[]>([]);

  protected readonly preview = signal<Student | null>(null);
  protected readonly previewLoading = signal(false);

  protected readonly editingId = signal<number | null>(null);
  protected readonly showCreate = signal(false);

  protected readonly createForm = this.fb.nonNullable.group({
    stFname: ['', Validators.required],
    stLname: ['', Validators.required],
    email: [''],
    deptId: [null as number | null],
    stAddress: [''],
    stAge: [null as number | null],
  });

  protected readonly editForm = this.fb.nonNullable.group({
    stFname: ['', Validators.required],
    stLname: ['', Validators.required],
    email: [''],
    deptId: [null as number | null],
    stAddress: [''],
    stAge: [null as number | null],
  });

  ngOnInit(): void {
    this.loadStudents();
  }

  protected openCreate(): void {
    this.editingId.set(null);
    this.clearPreview();
    this.showCreate.set(true);
  }

  protected cancelCreate(): void {
    this.showCreate.set(false);
    this.createForm.reset({
      stFname: '',
      stLname: '',
      email: '',
      deptId: null,
      stAddress: '',
      stAge: null,
    });
  }

  protected loadStudents(): void {
    this.errorMessages.set([]);
    this.loading.set(true);
    this.studentApi
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (rows) => this.students.set(rows),
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected loadPreview(id: number): void {
    this.previewLoading.set(true);
    this.preview.set(null);
    this.studentApi
      .getById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.previewLoading.set(false)),
      )
      .subscribe({
        next: (s) => this.preview.set(s),
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected clearPreview(): void {
    this.preview.set(null);
  }

  protected viewStudent(s: Student): void {
    this.editingId.set(null);
    this.showCreate.set(false);
    this.loadPreview(s.stId);
  }

  protected startEdit(s: Student): void {
    this.showCreate.set(false);
    this.preview.set(null);
    this.editingId.set(s.stId);
    this.editForm.patchValue({
      stFname: s.stFname ?? '',
      stLname: s.stLname ?? '',
      email: s.email ?? '',
      deptId: s.deptId ?? null,
      stAddress: s.stAddress ?? '',
      stAge: s.stAge ?? null,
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
    this.studentApi
      .create({
        stFname: raw.stFname,
        stLname: raw.stLname,
        email: raw.email?.trim() || undefined,
        deptId:
          raw.deptId != null && !Number.isNaN(Number(raw.deptId)) ? Number(raw.deptId) : undefined,
        stAddress: raw.stAddress?.trim() || undefined,
        stAge:
          raw.stAge != null && !Number.isNaN(Number(raw.stAge)) ? Number(raw.stAge) : undefined,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.cancelCreate();
          this.loadStudents();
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
    this.studentApi
      .update(id, {
        stFname: raw.stFname,
        stLname: raw.stLname,
        email: raw.email?.trim() || undefined,
        deptId:
          raw.deptId != null && !Number.isNaN(Number(raw.deptId)) ? Number(raw.deptId) : undefined,
        stAddress: raw.stAddress?.trim() || undefined,
        stAge:
          raw.stAge != null && !Number.isNaN(Number(raw.stAge)) ? Number(raw.stAge) : undefined,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (s) => {
          this.cancelEdit();
          this.loadStudents();
          if (this.preview()?.stId === s.stId) {
            this.preview.set(s);
          }
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }

  protected deleteStudent(s: Student): void {
    if (!confirm(`Delete student ${s.stFname ?? ''} ${s.stLname ?? ''} (${s.stId})?`)) {
      return;
    }
    this.busy.set(true);
    this.errorMessages.set([]);
    this.studentApi
      .delete(s.stId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          if (this.preview()?.stId === s.stId) {
            this.clearPreview();
          }
          if (this.editingId() === s.stId) {
            this.cancelEdit();
          }
          this.loadStudents();
        },
        error: (msgs: unknown) =>
          this.errorMessages.set(Array.isArray(msgs) ? (msgs as string[]) : [String(msgs)]),
      });
  }
}
