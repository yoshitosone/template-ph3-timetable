<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// 要望6：同じ教室・曜日・時限に、授業が2つ入らないようにする（DB が最後に止める）
return new class extends Migration
{
    public function up(): void
    {
        // 初期データで重なっていた木曜1限の B101（LI140 と ART100）のうち、ART100 を B102 へ動かす。授業は消さない
        DB::table('courses')
            ->where('code', 'ART100')
            ->where('room', 'B101')
            ->where('day', 4)
            ->where('period', 1)
            ->update(['room' => 'B102']);

        Schema::table('courses', function ($table) {
            $table->unique(['room', 'day', 'period'], 'courses_room_day_period_unique');
        });
    }

    public function down(): void
    {
        Schema::table('courses', function ($table) {
            $table->dropUnique('courses_room_day_period_unique');
        });
        // 動かした ART100 は、元には戻さない（戻すと重なりが復活するため）
    }
};
