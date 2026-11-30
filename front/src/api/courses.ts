import { isCourse } from "../w02/api.ts";
import type { Course } from "../types.ts";
import { apiFetch } from "./client";

export type LoadState =
  | { status: "loading" }
  | { status: "success"; courses: Course[] }
  | { status: "empty" }
  | { status: "error" }         // 200番台以外
  | { status: "network-error" }  // 通信できなかった
  | { status: "invalid-data" };   // 形の合わないデータ

export async function fetchCourses(): Promise<LoadState> {
  let response: Response;
  try {
    response = await apiFetch("/api/courses");
  } catch {
    return { status: "network-error" };
  }
  if (!response.ok) {
    return { status: "error" };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { status: "invalid-data" };
  }
  if (typeof body !== "object" || body === null) {
    return { status: "invalid-data" };
  }
  if (!("data" in body) || !Array.isArray(body.data)) {
    return { status: "invalid-data" };
  }
  if (body.data.length === 0) {
    return { status: "empty" };
  }
  if (!body.data.every(isCourse)) {
    return { status: "invalid-data" };
  }
  return { status: "success", courses: body.data };
}

export type Review = { id: number; user_id: number; body: string; author: string; created_at: string };
export type CourseDetailData = Course & { tags: string[]; reviews: Review[] };

export type DetailState =
  | { status: "loading" }
  | { status: "success"; course: CourseDetailData }
  | { status: "invalid-data" }
  | { status: "error" }
  | { status: "network-error" }
  | { status: "not-found" };

function isReview(value: unknown): value is Review {
  if (typeof value !== "object" || value === null) { return false; }
  if (Array.isArray(value)) { return false; }
  if (!("id" in value) || typeof value.id !== "number") { return false; }
  if (!("user_id" in value) || typeof value.user_id !== "number") { return false; }
  if (!("body" in value) || typeof value.body !== "string") { return false; }
  if (!("author" in value) || typeof value.author !== "string") { return false; }
  if (!("created_at" in value) || typeof value.created_at !== "string") { return false; }
  return true;
}

function isCourseDetail(value: unknown): value is CourseDetailData {
  if (!isCourse(value)) { return false; }
  if (!("tags" in value) || !Array.isArray(value.tags)) { return false; }
  if (!("reviews" in value) || !Array.isArray(value.reviews)) { return false; }
  if (!value.tags.every((tag) => typeof tag === "string")) { return false; }
  if (!value.reviews.every(isReview)) { return false; }
  return true;
}

export async function fetchCourseDetail(id: number): Promise<DetailState> {
  let response: Response;
  try {
    response = await apiFetch(`/api/courses/${id}`);
  } catch {
    return { status: "network-error" };
  }
  if (response.status === 404) {
    return { status: "not-found" };
  }
  if (!response.ok) {
    return { status: "error" };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { status: "invalid-data" };
  }
  if (typeof body !== "object" || body === null) {
    return { status: "invalid-data" };
  }
  if (!("data" in body) || !isCourseDetail(body.data)) {
    return { status: "invalid-data" };
  }
  return { status: "success", course: body.data };
}

export type CourseFormValues = {
  code: string;
  name: string;
  teacher: string;
  day: string;
  period: string;
  room: string;
  credits: string;
  required: boolean;
};

export type FieldName = "code" | "name" | "teacher" | "day" | "period" | "room" | "credits" | "required";
export type FieldErrors = Partial<Record<FieldName, string[]>>;

export type SubmitResult =
  | { status: "success"; id: number }
  | { status: "invalid"; errors: FieldErrors }
  | { status: "error" }
  | { status: "network-error" };

const FIELD_NAMES: FieldName[] = ["code", "name", "teacher", "day", "period", "room", "credits", "required"];

function isFieldName(value: string): value is FieldName {
  return FIELD_NAMES.some((name) => name === value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

// 空の文字は null にする(Number("") は 0 になり、「必須」ではなく範囲のエラーになるため)
function toNumberOrNull(value: string): number | null {
  return value === "" ? null : Number(value);
}

export async function submitCourse(values: CourseFormValues, id?: number): Promise<SubmitResult> {
  const payload = {
    code: values.code,
    name: values.name,
    teacher: values.teacher,
    day: toNumberOrNull(values.day),
    period: toNumberOrNull(values.period),
    room: values.room,
    credits: toNumberOrNull(values.credits),
    required: values.required,
  };

  const url = id === undefined ? "/api/courses" : `/api/courses/${id}`;
  const method = id === undefined ? "POST" : "PATCH";

  let response: Response;
  try {
    response = await apiFetch(url, {
      method,
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return { status: "network-error" };
  }

  // ① 422 のとき: 本文の errors を読み、{ status: "invalid", errors } を返す
  // ② 422 以外で、response.ok でないとき: { status: "error" }
  // ③ 成功のとき: 本文の data.id を読み、{ status: "success", id } を返す
  //    読めなければ { status: "error" }
  if (response.status === 422) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { status: "error" };
    }
    if (typeof body !== "object" || body === null) {
      return { status: "error" };
    }
    if (!("errors" in body) || typeof body.errors !== "object" || body.errors === null) {
      return { status: "error" };
    }
    const errors: FieldErrors = {};
    for (const [key, value] of Object.entries(body.errors)) {
      if (isFieldName(key) && isStringArray(value)) {
        errors[key] = value;
      }
    }
    return { status: "invalid", errors };
  }
  if (!response.ok) {
    return { status: "error" };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { status: "error" };
  }
  if (typeof body !== "object" || body === null) {
    return { status: "error" };
  }
  if (!("data" in body) || typeof body.data !== "object" || body.data === null) {
    return { status: "error" };
  }
  if (!("id" in body.data) || typeof body.data.id !== "number") {
    return { status: "error" };
  }
  return { status: "success", id: body.data.id };
}
