<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // 履修の申請を承認・却下できるのは管理者だけ
        Gate::define('decide-enrollments', function (User $user) {
            return $user->is_admin;
        });

        // W10: 授業を登録・更新できるのは、教務課（is_admin が true の人）だけ
        // ① メールアドレスや id ではなく、職員かどうかを表す列で決める
        Gate::define('manage-courses', function (User $user) {
            return $user->is_admin;
        });
    }
}
