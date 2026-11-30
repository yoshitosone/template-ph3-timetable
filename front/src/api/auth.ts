import type { Course } from "../types.ts";
import { isCourse } from "../w02/api.ts";
import { apiFetch } from "./client.ts";

export type User = { id: number; name: string; email: string; is_admin: boolean };

// ① ログイン状態の型（自分で書く）。
//    「確認中」「ログインしていない」「ログイン中（User を持つ）」の3つを、1つの型で表す。
//    Layout などで useState<AuthState> として使う
export type AuthState = "checking" | "not-logged-in" | { "logged-in": User };

// 職員（教務課）かどうか。画面の出し分けに使う（API が最後に止めるので、これは見た目だけ）
export function isAdmin(auth: AuthState): boolean {
  return typeof auth === "object" && auth["logged-in"].is_admin;
}

// ② 「ログインしていない」を表す HTTP ステータス（自分で入れる）
const UNAUTHORIZED = 401;

function isUser(value: unknown): value is User {
  if (typeof value !== "object" || value === null) { return false; }
  return (
    "id" in value && typeof value.id === "number" &&
    "name" in value && typeof value.name === "string" &&
    "email" in value && typeof value.email === "string" &&
    "is_admin" in value && typeof value.is_admin === "boolean"
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// ---- ログイン中の人 ----
export type FetchUserResult =
  | { status: "success"; user: User }
  | { status: "unauthorized" }
  | { status: "error" };

export async function fetchUser(): Promise<FetchUserResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/user");
  } catch {
    return { status: "error" };
  }
  if (response.status === UNAUTHORIZED) { return { status: "unauthorized" }; }
  if (!response.ok) { return { status: "error" }; }
  const body = await readJson(response);
  return isUser(body) ? { status: "success", user: body } : { status: "error" };
}

// ---- ログイン・ログアウト ----
export type LoginResult =
  | { status: "success"; user: User }
  | { status: "invalid"; message: string }
  | { status: "error" }
  | { status: "network-error" };

// 422 の本文 { errors: { email: ["…"] } } から、email の最初の文を取り出す
function readEmailError(body: unknown): string | null {
  if (typeof body !== "object" || body === null) { return null; }
  if (!("errors" in body) || typeof body.errors !== "object" || body.errors === null) { return null; }
  if (!("email" in body.errors) || !Array.isArray(body.errors.email)) { return null; }
  const first: unknown = body.errors.email[0];
  return typeof first === "string" ? first : null;
}

export async function login(email: string, password: string): Promise<LoginResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return { status: "network-error" };
  }
  const body = await readJson(response);
  if (response.status === 422) {
    return { status: "invalid", message: readEmailError(body) ?? "入力を確かめてください" };
  }
  if (!response.ok) { return { status: "error" }; }
  return isUser(body) ? { status: "success", user: body } : { status: "error" };
}

// 成功したら true。失敗（500 や通信エラー）なら false を返す。false のときは、ログイン状態を変えない
export async function logout(): Promise<boolean> {
  try {
    const response = await apiFetch("/api/logout", { method: "POST" });
    return response.ok;
  } catch {
    return false;
  }
}

// ---- 自分の時間割 ----
export type EntryStatus = "pending" | "approved" | "rejected";
export type MyEntry = { id: number; status: EntryStatus; course: Course };

function isEntryStatus(value: unknown): value is EntryStatus {
  return value === "pending" || value === "approved" || value === "rejected";
}

function isMyEntry(value: unknown): value is MyEntry {
  if (typeof value !== "object" || value === null) { return false; }
  return (
    "id" in value && typeof value.id === "number" &&
    "status" in value && isEntryStatus(value.status) &&
    "course" in value && isCourse(value.course)
  );
}

function readEntry(body: unknown): MyEntry | null {
  if (typeof body !== "object" || body === null || !("data" in body)) { return null; }
  return isMyEntry(body.data) ? body.data : null;
}

export type EntriesResult =
  | { status: "success"; entries: MyEntry[] }
  | { status: "unauthorized" }
  | { status: "error" };

export async function fetchMyEntries(): Promise<EntriesResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/me/entries");
  } catch {
    return { status: "error" };
  }
  if (response.status === UNAUTHORIZED) { return { status: "unauthorized" }; }
  if (!response.ok) { return { status: "error" }; }
  const body = await readJson(response);
  if (typeof body !== "object" || body === null || !("data" in body) || !Array.isArray(body.data)) {
    return { status: "error" };
  }
  const entries: MyEntry[] = [];
  for (const item of body.data) {
    if (!isMyEntry(item)) { return { status: "error" }; }
    entries.push(item);
  }
  return { status: "success", entries };
}

export type AddEntryResult =
  | { status: "success"; entry: MyEntry }
  | { status: "unauthorized" }
  | { status: "invalid"; message: string }
  | { status: "error" };

export async function addEntry(courseId: number): Promise<AddEntryResult> {
  let response: Response;
  try {
    response = await apiFetch("/api/me/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course_id: courseId }),
    });
  } catch {
    return { status: "error" };
  }
  if (response.status === UNAUTHORIZED) { return { status: "unauthorized" }; }
  if (response.status === 422) {
    return { status: "invalid", message: "この授業は申請できません（すでに申請済みか、存在しない授業です）" };
  }
  if (!response.ok) { return { status: "error" }; }
  const entry = readEntry(await readJson(response));
  return entry === null ? { status: "error" } : { status: "success", entry };
}

export type RemoveEntryResult =
  | { status: "success" }
  | { status: "unauthorized" }
  | { status: "forbidden" }
  | { status: "error" };

export async function removeEntry(id: number): Promise<RemoveEntryResult> {
  let response: Response;
  try {
    response = await apiFetch(`/api/me/entries/${id}`, { method: "DELETE" });
  } catch {
    return { status: "error" };
  }
  if (response.status === UNAUTHORIZED) { return { status: "unauthorized" }; }
  if (response.status === 403) { return { status: "forbidden" }; }
  return response.ok ? { status: "success" } : { status: "error" };
}
