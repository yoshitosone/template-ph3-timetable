<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

// W9: 画面（React）からのログイン・ログアウト。Sanctum の SPA 認証（セッション + CSRF）を使う
class AuthApiController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate(
            ['email' => ['required', 'email'], 'password' => ['required']],
            [
                'email.required' => 'メールアドレスを入力してください',
                'email.email' => 'メールアドレスの形式で入力してください',
                'password.required' => 'パスワードを入力してください',
            ]
        );

        // ① メールアドレスとパスワードが合えばログインする。合わなければ 422 と errors.email
        if (! Auth::attempt($credentials)) {
            return response()->json([
                'message' => 'メールアドレスかパスワードが違います',
                'errors' => ['email' => ['メールアドレスかパスワードが違います']],
            ], 422);
        }

        // ② ログインできた直後に、セッションの id を作り直す（セッション固定攻撃の対策）
        $request->session()->regenerate();

        return response()->json(Auth::user()->only(['id', 'name', 'email']));
    }

    public function logout(Request $request)
    {
        // ③ ログアウトして、④ セッションを捨て、⑤ CSRF のトークンも作り直す（web 版の AuthController と同じ並び）
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
