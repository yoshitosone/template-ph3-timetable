import type { FormEvent } from "react";

// 見た目だけの部品（W9）。入力値・送信・エラーは、親（LoginPage）が持つ
type Props = {
  email: string;
  password: string;
  emailError: string | null;
  passwordError: string | null;
  submitting: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function LoginForm({
  email,
  password,
  emailError,
  passwordError,
  submitting,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-sm flex-col gap-3 p-4">
      <h1 className="text-xl">ログイン</h1>

      <div className="flex flex-col gap-1">
        <label htmlFor="login-email">メールアドレス</label>
        <input
          id="login-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          className="border p-2"
        />
        {emailError !== null && <p className="text-sm text-red-600">{emailError}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="login-password">パスワード</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          className="border p-2"
        />
        {passwordError !== null && <p className="text-sm text-red-600">{passwordError}</p>}
      </div>

      <button type="submit" disabled={submitting} className="border p-2 disabled:opacity-50">
        {submitting ? "ログイン中…" : "ログインする"}
      </button>
    </form>
  );
}
