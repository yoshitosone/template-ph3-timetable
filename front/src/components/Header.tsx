import { Link } from "react-router";

// 見た目だけの部品（W9）。ログイン中の人の名前とログアウトボタンは、親（Layout）から受け取る
type Props = {
  userName: string | null;
  loggingOut: boolean;
  logoutError: string | null;
  onLogout: () => void;
};

export function Header({ userName, loggingOut, logoutError, onLogout }: Props) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b p-4">
      <nav className="flex gap-4">
        <Link to="/" className="underline">自分の時間割</Link>
        <Link to="/courses" className="underline">授業の一覧</Link>
      </nav>
      <div className="ml-auto flex items-center gap-3">
        {userName !== null && (
          <>
            <span>{userName}</span>
            <button type="button" onClick={onLogout} disabled={loggingOut} className="border px-2 disabled:opacity-50">
              ログアウト
            </button>
          </>
        )}
        {logoutError !== null && <span className="text-sm text-red-600">{logoutError}</span>}
      </div>
    </header>
  );
}
