<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// 要望5：職員と授業に「学部」を持たせる。空（NULL）は、職員では教務課、授業では全学共通
return new class extends Migration
{
    private const INFO = ['CS101', 'IE110', 'DB210', 'PG220', 'NW220', 'DS230', 'PG120', 'AL230', 'SE240', 'UX250', 'SE300', 'AI260'];
    private const ECON = ['EC100', 'ST201', 'MK210', 'BZ120', 'CA200'];

    public function up(): void
    {
        Schema::table('users', function ($table) {
            $table->string('faculty')->nullable();
        });
        Schema::table('courses', function ($table) {
            $table->string('faculty')->nullable();
        });

        // 初期データの授業の学部（docs/api/faculty-staff.md の割り当て）。ここに無い授業は全学共通（NULL）のまま
        DB::table('courses')->whereIn('code', self::INFO)->update(['faculty' => '情報学部']);
        DB::table('courses')->whereIn('code', self::ECON)->update(['faculty' => '経済学部']);
    }

    public function down(): void
    {
        Schema::table('courses', function ($table) {
            $table->dropColumn('faculty');
        });
        Schema::table('users', function ($table) {
            $table->dropColumn('faculty');
        });
    }
};
