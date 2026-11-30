import { Navigate, Outlet, useLocation, useOutletContext } from "react-router";
import type { LayoutContext } from "./Layout.tsx";

// ログインが要る画面を包む。ログイン済みのときだけ、中の画面（Outlet）を出す
export function RequireLogin() {
  const layoutContext = useOutletContext<LayoutContext>();
  const location = useLocation();

  // 確認中は何も描かない（ログイン前に時間割が一瞬でも出ないように）
  if (layoutContext.auth === "checking") {
    return <p className="p-4">確認中…</p>;
  }

  if (layoutContext.auth === "not-logged-in") {
    // ③ /login へ移す。ログイン後に元の画面へ戻すため、今の場所（location.pathname + location.search）を
    //    state の from として渡す。履歴には残さない（replace）
  return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;  
  }

  // ログイン中。親（Layout）から受け取った context を、そのまま中の画面へ渡す
  return <Outlet context={layoutContext} />;
}
