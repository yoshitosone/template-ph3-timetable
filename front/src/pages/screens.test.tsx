import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { routes } from "../routes.tsx";

// 画面のテスト。本物の API にはつながず、fetch を偽物に差し替える。要素は、役割・ラベル・表示の文字で探す
// テストの名前は自分で決めた。中身は AI が下書きし、壊して落ちることを確かめてから採用した

const STUDENT = { id: 1, name: "青木 さくら", email: "student1@example.com", is_admin: false };
const STAFF = { id: 2, name: "教務課", email: "admin@example.com", is_admin: true };
const COURSE = {
  id: 1,
  code: "CS101",
  name: "プログラミング入門",
  teacher: "前田 光",
  day: 1,
  period: 1,
  room: "J201",
  credits: 2,
  required: true,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type Handler = (init: RequestInit | undefined) => Response | Promise<Response>;

// URL ごとに返す応答を決めて、fetch を差し替える。決めていない URL は 404 にする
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

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("画面", () => {
  it("登録フォームで 422 が返ると、授業コードの近くにエラー文が出る", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STAFF),
      "/sanctum/csrf-cookie": () => new Response(null, { status: 204 }),
      "/api/courses": () =>
        jsonResponse({ message: "この授業コードはすでに存在します", errors: { code: ["この授業コードはすでに存在します"] } }, 422),
    });
    const user = userEvent.setup();
    renderAt("/courses/new");

    await user.type(await screen.findByLabelText("授業コード"), "CS101");
    await user.type(screen.getByLabelText("授業名"), "テスト");
    await user.selectOptions(screen.getByLabelText("曜日"), "月");
    await user.selectOptions(screen.getByLabelText("時限"), "1限");
    await user.type(screen.getByLabelText("教室"), "J201");
    await user.type(screen.getByLabelText("単位"), "2");
    await user.click(screen.getByRole("button", { name: "登録する" }));

    expect(await screen.findByText("この授業コードはすでに存在します")).toBeInTheDocument();
    expect(screen.getByLabelText("授業コード")).toHaveAccessibleDescription("この授業コードはすでに存在します");
  });

  it("授業の一覧は、読み込み中に「読み込み中」と出る", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      // 返事が来ないままにして、読み込み中の表示を見る
      "/api/courses": () => new Promise<Response>(() => {}),
    });
    renderAt("/courses");

    expect(await screen.findByText("読み込み中")).toBeInTheDocument();
  });

  it("授業の一覧は、読み込みに失敗すると「授業を読み込めませんでした」と出る", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses": () => jsonResponse({ message: "Server Error" }, 500),
    });
    renderAt("/courses");

    expect(await screen.findByText("授業を読み込めませんでした")).toBeInTheDocument();
  });

  it("授業の一覧は、成功すると授業の名前が表示される", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses": () => jsonResponse({ data: [COURSE] }),
    });
    renderAt("/courses");

    expect(await screen.findByText("プログラミング入門")).toBeInTheDocument();
  });

  it("ログインしていない人が自分の時間割を開くと /login へ移る", async () => {
    stubFetch({
      "/api/user": () => jsonResponse({ message: "Unauthenticated." }, 401),
    });
    const router = renderAt("/");

    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });

  it("ログインしている学生には、授業を登録するリンクが出ない", async () => {
    stubFetch({
      "/api/user": () => jsonResponse(STUDENT),
      "/api/courses": () => jsonResponse({ data: [COURSE] }),
    });
    renderAt("/courses");

    // 一覧が出てから確かめる（読み込み前は、リンクが無いのが当たり前なので）
    await screen.findByText("プログラミング入門");
    expect(screen.queryByRole("link", { name: "授業を登録する" })).not.toBeInTheDocument();
  });
});
