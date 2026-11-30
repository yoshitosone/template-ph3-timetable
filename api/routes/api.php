<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthApiController;
use App\Http\Controllers\CourseApiController;
use App\Http\Controllers\MeEntryApiController;

// ここに書いたルートは、URL の頭に /api が付く（/user なら /api/user）。
// W5 から、画面（React）に JSON を返すルートをここに足していく。

// W9: ログインと、ログイン中の人だけが使える API（Sanctum の SPA 認証。画面は Cookie のセッションで「だれか」を伝える）
Route::post('/login', [AuthApiController::class, 'login']);

// auth:sanctum は、ログインしていなければ 401 を返す
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthApiController::class, 'logout']);
    // ⑩ 返すのは id・name・email だけ（パスワードのハッシュなどは出さない）
    Route::get('/user', fn (Request $request) => $request->user()->only(['id', 'name', 'email']));

    Route::get('/me/entries', [MeEntryApiController::class, 'index']);
    Route::post('/me/entries', [MeEntryApiController::class, 'store']);
    Route::delete('/me/entries/{id}', [MeEntryApiController::class, 'destroy'])->whereNumber('id');
});

Route::get('/courses', [CourseApiController::class, 'index']);
Route::get('/courses/{course}', [CourseApiController::class, 'show'])->whereNumber('course');
Route::post('/courses', [CourseApiController::class, 'store']);
Route::patch('/courses/{course}', [CourseApiController::class, 'update'])->whereNumber('course');
