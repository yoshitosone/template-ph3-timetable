<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthApiController;
use App\Http\Controllers\CourseApiController;
use App\Http\Controllers\CourseCsvController;
use App\Http\Controllers\MeEntryApiController;
use App\Http\Controllers\ReviewApiController;

// ここに書いたルートは、URL の頭に /api が付く（/user なら /api/user）。
// W5 から、画面（React）に JSON を返すルートをここに足していく。

// W9: ログインと、ログイン中の人だけが使える API（Sanctum の SPA 認証。画面は Cookie のセッションで「だれか」を伝える）
Route::post('/login', [AuthApiController::class, 'login']);

// auth:sanctum は、ログインしていなければ 401 を返す
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthApiController::class, 'logout']);
    // 返すのは id・name・email・is_admin だけ（パスワードのハッシュなどは出さない）
    Route::get('/user', fn (Request $request) => $request->user()->only(['id', 'name', 'email', 'is_admin']));

    Route::get('/me/entries', [MeEntryApiController::class, 'index']);
    Route::post('/me/entries', [MeEntryApiController::class, 'store']);
    Route::delete('/me/entries/{id}', [MeEntryApiController::class, 'destroy'])->whereNumber('id');

    // W12: レビューを書く（承認された学生だけ）・消す（本人か職員だけ）。許すかどうかはコントローラーで決める
    Route::post('/courses/{course}/reviews', [ReviewApiController::class, 'store'])->whereNumber('course');
    Route::delete('/reviews/{review}', [ReviewApiController::class, 'destroy'])->whereNumber('review');
});

Route::get('/courses', [CourseApiController::class, 'index']);
Route::get('/courses/{course}', [CourseApiController::class, 'show'])->whereNumber('course');

// W10: 登録・更新は職員だけ。ログインしていなければ 401、職員でなければ 403
// ② 2つ目は、Gate「manage-courses」で止めるミドルウェア（can: に Gate の名前を続ける）
Route::middleware(['auth:sanctum', 'can:manage-courses'])->group(function () {
    Route::post('/courses', [CourseApiController::class, 'store']);
    Route::patch('/courses/{course}', [CourseApiController::class, 'update'])->whereNumber('course');

});

// 要望4: 授業を CSV で取り出す。要望5で、教務課（学部が空の職員）だけにした（学部の職員は 403）
Route::get('/courses.csv', [CourseCsvController::class, 'index'])->middleware(['auth:sanctum', 'can:head-office']);
