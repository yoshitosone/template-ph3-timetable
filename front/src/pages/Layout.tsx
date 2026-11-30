import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Outlet, useNavigate } from "react-router";
import { fetchUser, logout } from "../api/auth.ts";
import type { AuthState } from "../api/auth.ts";
import { Header } from "../components/Header.tsx";

// 子の画面（Outlet の中）へ渡すもの。ログイン状態と、それを変える関数
export type LayoutContext = {
  auth: AuthState;
  setAuth: Dispatch<SetStateAction<AuthState>>;
};

export function Layout() {
  const [auth, setAuth] = useState<AuthState>("checking");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const navigate = useNavigate();

  // 最初に1回、「今ログインしているか」をサーバーに聞く
  useEffect(() => {
    fetchUser().then((result) => {
      // ① 成功なら「ログイン中（result.user を持つ）」、それ以外（401 も通信の失敗も）は「ログインしていない」にする
      if (result.status === "success") {
        setAuth({ "logged-in": result.user });
      } else {
        setAuth("not-logged-in");
      }
    });
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    const ok = await logout();
    setLoggingOut(false);
    if (ok) {
      // ② ログアウトできたときだけ「ログインしていない」にして、/login へ移す
      setAuth("not-logged-in");
      navigate("/login");
    } else {
      // 失敗（500 など）のときは、ログイン状態を変えない
      setLogoutError("ログアウトできませんでした。もう一度試してください");
    }
  }

  const userName = typeof auth === "object" ? auth["logged-in"].name : null;

  return (
    <div>
      <Header userName={userName} loggingOut={loggingOut} logoutError={logoutError} onLogout={handleLogout} />
      <Outlet context={{ auth, setAuth } satisfies LayoutContext} />
    </div>
  );
}
