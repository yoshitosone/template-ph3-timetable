<?php

namespace App\Http\Controllers;

use App\Models\Course;
use Illuminate\Http\Request;

// 要望4: 授業を CSV で取り出す（約束は docs/api/courses-csv.md）
class CourseCsvController extends Controller
{
    private const DAY_NAMES = ['', '月', '火', '水', '木', '金'];

    public function index(Request $request)
    {
        $request->validate(['day' => 'nullable|integer|in:1,2,3,4,5']);

        $query = Course::orderBy('day')->orderBy('period')->orderBy('code');
        if ($request->filled('day')) {
            $query->where('day', $request->input('day'));
        }

        $lines = [implode(',', ['授業コード', '授業名', '担当', '曜日', '時限', '教室', '単位'])];
        foreach ($query->get() as $course) {
            $lines[] = implode(',', [
                $this->cell($course->code),
                $this->cell($course->name),
                $this->cell($course->teacher ?? ''),   // 担当が決まっていない授業は空
                self::DAY_NAMES[$course->day],
                (string) $course->period,
                $this->cell($course->room),
                (string) $course->credits,
            ]);
        }

        return response(implode("\r\n", $lines) . "\r\n", 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="courses.csv"',
        ]);
    }

    // 1つの値を CSV の1列にする
    private function cell(string $value): string
    {
        // 表計算ソフトで式として計算されないよう、= + - @ で始まる値の頭に ' を足す
        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@'], true)) {
            $value = "'" . $value;
        }
        // カンマ・ダブルクォート・改行があるときは、全体を " で囲み、中の " は "" にする
        if (preg_match('/[",\r\n]/', $value) === 1) {
            $value = '"' . str_replace('"', '""', $value) . '"';
        }

        return $value;
    }
}
