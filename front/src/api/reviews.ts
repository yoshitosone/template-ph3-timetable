import type { Review } from "./courses.ts";
import { apiFetch } from "./client.ts";

// レビューを書く API（約束は docs/api/reviews.md）
export type PostReviewResult =
  | { status: "success"; review: Review }
  | { status: "unauthorized" }        // 401 ログインしていない
  | { status: "forbidden" }           // 403 受講が承認されていない
  | { status: "invalid"; message: string } // 422 本文の決まりを破った、またはもう書いている
  | { status: "error" };              // それ以外・通信の失敗・形の合わない返事

function isReview(value: unknown): value is Review {
  if (typeof value !== "object" || value === null) { return false; }
  return (
    "id" in value && typeof value.id === "number" &&
    "user_id" in value && typeof value.user_id === "number" &&
    "body" in value && typeof value.body === "string" &&
    "author" in value && typeof value.author === "string" &&
    "created_at" in value && typeof value.created_at === "string"
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// 422 の本文 { errors: { body: ["…"] } } から、body の最初の文を取り出す
function readBodyError(body: unknown): string | null {
  if (typeof body !== "object" || body === null) { return null; }
  if (!("errors" in body) || typeof body.errors !== "object" || body.errors === null) { return null; }
  if (!("body" in body.errors) || !Array.isArray(body.errors.body)) { return null; }
  const first: unknown = body.errors.body[0];
  return typeof first === "string" ? first : null;
}

export async function postReview(courseId: number, body: string): Promise<PostReviewResult> {
  let response: Response;
  try {
    response = await apiFetch(`/api/courses/${courseId}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
  } catch {
    return { status: "error" };
  }
  if (response.status === 401) { return { status: "unauthorized" }; }
  if (response.status === 403) { return { status: "forbidden" }; }
  const json = await readJson(response);
  if (response.status === 422) {
    return { status: "invalid", message: readBodyError(json) ?? "レビューの入力を確かめてください" };
  }
  if (!response.ok) { return { status: "error" }; }
  if (typeof json !== "object" || json === null || !("data" in json) || !isReview(json.data)) {
    return { status: "error" };
  }
  return { status: "success", review: json.data };
}
