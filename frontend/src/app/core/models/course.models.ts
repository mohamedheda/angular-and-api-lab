/** GET /api/Course — list item */
export interface CourseListItem {
  crsId: number;
  crsName: string;
  crsDuration: number;
  topId: number;
  topicName?: string;
}

/** GET /api/Course/{id} — detail (may include list fields plus navigation) */
export interface CourseDetail extends CourseListItem {
  // extend when API adds fields
}

/**
 * POST/PUT /api/Course — minimal body (no nav props).
 */
export interface CourseCreatePayload {
  crsId: number;
  crsName: string;
  crsDuration: number;
  topId: number;
}

export type CourseUpsertPayload = CourseCreatePayload;

/** POST /api/Course/{id}/enroll — omit stId for self-enroll; set stId when admin assigns a student */
export interface EnrollCoursePayload {
  stId?: number;
}
