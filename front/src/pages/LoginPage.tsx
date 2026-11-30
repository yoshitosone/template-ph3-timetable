import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useLocation, useNavigate, useOutletContext } from "react-router";
import { login } from "../api/auth.ts";
import { LoginForm } from "../components/LoginForm.tsx";
import type { LayoutContext } from "./Layout.tsx";

// RequireLogin が state に入れた「戻り先」を読む。無い・変な値のときは "/"
function readFrom(state: unknown): string {
  if (typeof state === "object" && state !== null && "from" in state && typeof state.from === "string") {
    return state.from.startsWith("/") && !state.from.startsWith("//") ? state.from : "/";
  }
  return "/";
}

export function LoginPage() {
  const { auth, setAuth } = useOutletContext<LayoutContext>();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = readFrom(location.state);

  // すでにログインしているのに /login を開いたら、戻り先へ移す
  if (typeof auth === "object") {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) { return; }
    setSubmitting(true);
    setEmailError(null);
    const result = await login(email, password);
    setSubmitting(false);

    if (result.status === "success") {
      // ④ ログイン中にして（result.user を持つ）、戻り先（from）へ移す。履歴には残さない（replace: true）
      setAuth({ "logged-in": result.user });
      navigate(from, { replace: true });
    } else if (result.status === "invalid") {
      setEmailError(result.message);
    } else {
      setEmailError("ログインできませんでした。しばらくしてからもう一度試してください");
    }
  }

  return (
    <LoginForm
      email={email}
      password={password}
      emailError={emailError}
      passwordError={null}
      submitting={submitting}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
    />
  );
}
