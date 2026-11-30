<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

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

        // W10: 失敗が続いたら止める。数えるのは「メールアドレス + IP」ごと
        $key = 'login:'.Str::lower($credentials['email']).'|'.$request->ip();
        // ④ 失敗が（回数）に達していたら、正しいパスワードでも 429 で止める。回数は3〜10回の間で決める
        if (RateLimiter::tooManyAttempts($key, 5)) {
            return response()->json([
                'message' => 'ログインの失敗が続いたため、しばらく待ってからもう一度試してください',
                'errors' => ['email' => ['ログインの失敗が続いたため、しばらく待ってからもう一度試してください']],
            ], 429);
        }

        // ① メールアドレスとパスワードが合えばログインする。合わなければ 422 と errors.email
        if (! Auth::attempt($credentials)) {
            // ⑤ 失敗を1回数える。数えておく時間（秒）を第2引数に入れる
            RateLimiter::hit($key, 60);

            return response()->json([
                'message' => 'メールアドレスかパスワードが違います',
                'errors' => ['email' => ['メールアドレスかパスワードが違います']],
            ], 422);
        }

        // ⑥ 成功したら、数えた失敗を0に戻す（RateLimiter の、数を消すメソッド）
        RateLimiter::clear($key);

        // ② ログインできた直後に、セッションの id を作り直す（セッション固定攻撃の対策）
        $request->session()->regenerate();

        return response()->json(Auth::user()->only(['id', 'name', 'email', 'is_admin']));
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
