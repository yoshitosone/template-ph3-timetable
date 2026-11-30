<?php

namespace Database\Factories;

use App\Models\Course;
use Illuminate\Database\Eloquent\Factories\Factory;

// W11：テストで使う授業を作る。CourseFactory::new()->create([...]) のように使い、テストに関係する列だけを上書きする
// Course モデルには HasFactory を付けていないので、Course::factory() ではなく CourseFactory::new() と書く
/**
 * @extends Factory<Course>
 */
class CourseFactory extends Factory
{
    protected $model = Course::class;

    // 何個目のファクトリの授業か（要望6で教室・曜日・時限に unique 制約が付いたので、授業どうしが同じコマにならないよう順番に変える）
    private static int $slotNumber = 0;

    public function definition(): array
    {
        // 初期データには6限の授業がないので、6限にすれば初期データとは重ならない。教室と曜日を順番に変えて、ファクトリの授業どうしも重ならないようにする
        $rooms = ['A101', 'A202', 'B101', 'B102', 'B203', 'C201', 'C305', 'D110', 'J101', 'J201', 'J202', 'J301', 'J302'];
        $n = self::$slotNumber++;

        return [
            // 授業コードの決まり（英大文字2〜3文字と数字3つ）に合い、初期データの授業とは重ならないコード
            'code' => 'TS' . fake()->unique()->numberBetween(100, 999),
            'name' => 'テスト用の授業',
            'teacher' => fake()->name(),
            'day' => intdiv($n, count($rooms)) % 5 + 1,
            'period' => 6,
            'room' => $rooms[$n % count($rooms)],
            'credits' => 2,
            'required' => false,
        ];
    }
}
