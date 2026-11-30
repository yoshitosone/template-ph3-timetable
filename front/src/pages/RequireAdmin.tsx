import { Outlet, useOutletContext } from "react-router";
import { isAdmin } from "../api/auth.ts";
import type { LayoutContext } from "./Layout.tsx";

// 職員（教務課）だけが見られる画面を包む。RequireLogin の中に置くので、ここに来る時点でログインは済んでいる。
// 見た目の出し分けだけ。本当に止めるのは API の 403
export function RequireAdmin() {
  const layoutContext = useOutletContext<LayoutContext>();

  if (!isAdmin(layoutContext.auth)) {
    return (
      <main className="p-4">
        <p role="alert" className="text-red-600">このページを見る権限がありません</p>
      </main>
    );
  }

  return <Outlet context={layoutContext} />;
}
