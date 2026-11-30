import { isCourse } from "../w02/api.ts";
import type { Course } from "../types.ts";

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
    response = await fetch("/api/courses");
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

export type Review = { id: number; body: string; author: string; created_at: string };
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
    response = await fetch(`/api/courses/${id}`);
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
