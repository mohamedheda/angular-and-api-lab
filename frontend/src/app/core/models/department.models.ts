/** GET /api/Department — summary row */
export interface DepartmentSummary {
  deptId: number;
  deptName: string;
  deptDesc: string;
  deptLocation: string;
  studentCount?: number;
}

/** @deprecated use DepartmentSummary */
export type DepartmentListItem = DepartmentSummary;

/** POST/PUT — create/update payload */
export interface DepartmentUpsertPayload {
  deptId: number;
  deptName: string;
  deptDesc: string;
  deptLocation: string;
  deptManager?: string | number;
  managerHiredate?: string | null;
}

/** POST .../courses/add and .../courses/remove */
export interface DepartmentCoursesMutationPayload {
  courseIds: number[];
}

/** POST .../students/add and .../students/remove — align property name with your API if needed */
export interface DepartmentStudentsMutationPayload {
  stIds: number[];
}
