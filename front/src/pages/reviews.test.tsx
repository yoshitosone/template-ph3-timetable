import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { routes } from "../routes.tsx";

// レビューを書く画面のテスト（W12）。本物の API にはつながず、fetch を偽物に差し替える
// テストの名前は AI が付けた（約束 docs/api/reviews.md に書いたのは API 側の5つ）。中身は AI が下書きし、壊して落ちることを確かめてから採用した

const STUDENT = { id: 1, name: "青木 さくら", email: "student1@example.com", is_admin: false };
const COURSE_DETAIL = {
  id: 7,
  code: "CS101",
  name: "プログラミング入門",
  teacher: "前田 光",
  day: 1,
  period: 1,
  room: "J201",
  credits: 2,
  required: true,
  tags: [],
  reviews: [],
};
const BODY = "よい授業でした";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

function stubFetch(handlers: Record<string, Handler>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
      const handler = handlers[url];
      return handler === undefined ? jsonResponse({}, 404) : handler(init);
    }),
  );
}

function entriesResponse(status: "approved" | "pending") {
  return jsonResponse({ data: [{ id: 3, status, course: COURSE_DETAIL }] });
}

function renderCourse() {
  const router = createMemoryRouter(routes, { initialEntries: ["/courses/7"] });
  render(<RouterProvider router={router} />);
}

describe("レビューを書く画面", () => {
  it("承認された学生が投稿すると、返事を待たずにレビューが一覧に出る", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses/7": () => jsonResponse({ data: COURSE_DETAIL }),
      "/api/me/entries": () => entriesResponse("approved"),
      "/sanctum/csrf-cookie": () => new Response(null, { status: 204 }),
      // 返事を返さないままにして、返事の前の表示を見る
      "/api/courses/7/reviews": () => new Promise<Response>(() => {}),
    });
    const user = userEvent.setup();
    renderCourse();

    await user.type(await screen.findByLabelText("レビュー（500文字まで）"), BODY);
    await user.click(screen.getByRole("button", { name: "投稿する" }));

    expect(await screen.findByText(BODY)).toBeInTheDocument();
    expect(screen.getByText(/送信中/)).toBeInTheDocument();
  });

  it("投稿に失敗すると、仮のレビューが消えて、書いた文が入力欄に戻り、理由が出る", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses/7": () => jsonResponse({ data: COURSE_DETAIL }),
      "/api/me/entries": () => entriesResponse("approved"),
      "/sanctum/csrf-cookie": () => new Response(null, { status: 204 }),
      "/api/courses/7/reviews": () =>
        jsonResponse({ message: "x", errors: { body: ["レビューは500文字以内で入力してください"] } }, 422),
    });
    const user = userEvent.setup();
    renderCourse();

    await user.type(await screen.findByLabelText("レビュー（500文字まで）"), BODY);
    await user.click(screen.getByRole("button", { name: "投稿する" }));

    expect(await screen.findByText("レビューは500文字以内で入力してください")).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
    expect(screen.getByLabelText("レビュー（500文字まで）")).toHaveValue(BODY);
  });

  it("ログインしていないと、書けない理由が出てフォームは出ない", async () => {
    stubFetch({
      "/api/user": () => jsonResponse({ message: "Unauthenticated." }, 401),
      "/api/courses/7": () => jsonResponse({ data: COURSE_DETAIL }),
    });
    renderCourse();

    expect(await screen.findByText("ログインするとレビューを書けます")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "投稿する" })).not.toBeInTheDocument();
  });

  it("受講が承認されていない学生には、書けない理由が出てフォームは出ない", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses/7": () => jsonResponse({ data: COURSE_DETAIL }),
      "/api/me/entries": () => entriesResponse("pending"),
    });
    renderCourse();

    expect(await screen.findByText("受講が承認された授業にだけレビューを書けます")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "投稿する" })).not.toBeInTheDocument();
  });

  it("すでにレビューを書いた学生には、書けない理由が出てフォームは出ない", async () => {
    const written = { id: 9, user_id: STUDENT.id, body: "前に書いたレビュー", author: STUDENT.name, created_at: "2026-11-30" };
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses/7": () => jsonResponse({ data: { ...COURSE_DETAIL, reviews: [written] } }),
      "/api/me/entries": () => entriesResponse("approved"),
    });
    renderCourse();

    expect(await screen.findByText("この授業にはもうレビューを書いています")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "投稿する" })).not.toBeInTheDocument();
  });
});
