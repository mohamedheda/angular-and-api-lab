/** GET /api/Student — list/detail shape */
export interface Student {
  stId: number;
  stFname?: string;
  stLname?: string;
  email?: string;
  deptId?: number;
  stAddress?: string;
  stAge?: number;
  deptName?: string;
}

/** @deprecated use Student */
export type StudentListItem = Student;

/** POST/PUT body (no server-only fields) */
export interface StudentUpsertPayload {
  stFname: string;
  stLname: string;
  email?: string;
  deptId?: number;
  stAddress?: string;
  stAge?: number;
}
