import type { Course } from "../w01/timetable.ts";
import type { FetchFn } from "./fake-api.ts";

export type LoadResult =
  | { ok: true; courses: Course[] }
  | { ok: false; reason: "server" | "network" }
  | { ok: false; reason: "invalid"; ids: number[] };

export function isCourse(value: unknown): value is Course {
  if (typeof value !== "object" || value === null) { return false; }
  if (Array.isArray(value)) { return false; }
  if (!("id" in value && typeof value.id === "number")) { return false; }
  if (!("code" in value && typeof value.code === "string")) { return false; }
  if (!("name" in value && typeof value.name === "string")) { return false; }
  if (!("teacher" in value && (typeof value.teacher === "string" || value.teacher === null))) { return false; }
  if (!("day" in value && (value.day === 1 || value.day === 2 || value.day === 3 || value.day === 4 || value.day === 5))) { return false; }
  if (!("period" in value && typeof value.period === "number")) { return false; }
  if (!("room" in value && typeof value.room === "string")) { return false; }
  if (!("credits" in value && typeof value.credits === "number")) { return false; }
  if (!("required" in value && typeof value.required === "boolean")) { return false; }
  return true;
}

export async function loadCourses(fetchFn: FetchFn): Promise<LoadResult> {
  let response: Response;
  try {
    response = await fetchFn("/api/courses");
  } catch {
    return { ok: false, reason: "network" };
  }
  if (!response.ok) { return { ok: false, reason: "server" }; }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: "invalid", ids: [] };
  }
  if (!Array.isArray(body)) { return { ok: false, reason: "invalid", ids: [] }; }

  const ids: number[] = [];
  let hasInvalid = false;
  for (const item of body) {
    if (!isCourse(item)) {
      hasInvalid = true;
      if (typeof item === "object" && item !== null && "id" in item && typeof item.id === "number") {
        ids.push(item.id);
      }
    }
  }
  if (hasInvalid) { return { ok: false, reason: "invalid", ids }; }
  return { ok: true, courses: body.filter(isCourse) };
}
