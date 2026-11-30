<?php

namespace App\Providers;

use App\Models\Course;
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

        // 要望5：教務課（学部が空の職員）だけ。CSV の取り出しなど、全学にまたがるもの
        Gate::define('head-office', function (User $user) {
            return $user->isHeadOffice();
        });

        // 要望5：この授業を扱えるか。教務課はどの授業も、学部の職員は自分の学部の授業だけ
        Gate::define('manage-course', function (User $user, Course $course) {
            return $user->canManageCourse($course);
        });

        // W10: 授業を登録・更新できるのは、教務課（is_admin が true の人）だけ
        // ① メールアドレスや id ではなく、職員かどうかを表す列で決める
        Gate::define('manage-courses', function (User $user) {
            return $user->is_admin;
        });
    }
}
