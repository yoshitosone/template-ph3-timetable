<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Database\Factories\CourseFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

// 同じ教室・曜日・時限に、授業が2つ入らないこと（要望6）。約束は docs/api/room-conflict.md
// テストの名前は自分で決めた。中身は AI が下書きし、壊して落ちることを確かめてから採用した
class RoomConflictTest extends TestCase
{
    use DatabaseTransactions;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'code' => 'TS901',
            'name' => 'テスト用の授業',
            'teacher' => null,
            'day' => 1,
            'period' => 6,
            'room' => 'J302',
            'credits' => 2,
            'required' => false,
        ], $overrides);
    }

    public function test_職員が、すでにある授業と同じ教室・曜日・時限で登録すると、422になる(): void
    {
        $staff = User::factory()->admin()->create();
        $existing = Course::where('code', 'CS101')->first();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->payload([
            'room' => $existing->room, 'day' => $existing->day, 'period' => $existing->period,
        ]));

        $response->assertStatus(422)->assertJsonValidationErrors('room');
        $this->assertDatabaseMissing('courses', ['code' => 'TS901']);
    }

    public function test_職員が、ほかの授業と同じ教室・曜日・時限に変えて更新すると、422になる(): void
    {
        $staff = User::factory()->admin()->create();
        $existing = Course::where('code', 'CS101')->first();
        $course = CourseFactory::new()->create();

        $response = $this->actingAs($staff)->patchJson("/api/courses/{$course->id}", [
            'room' => $existing->room, 'day' => $existing->day, 'period' => $existing->period,
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors('room');
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'room' => $course->room]);
    }

    public function test_初期データを読み込んだとき、教室・曜日・時限が重なる授業は1件もない(): void
    {
        $overlaps = DB::table('courses')
            ->select('room', 'day', 'period')
            ->groupBy('room', 'day', 'period')
            ->havingRaw('count(*) > 1')
            ->get();

        $this->assertCount(0, $overlaps);
        // 動かした ART100 は消えずに残っている
        $this->assertSame('B102', Course::where('code', 'ART100')->first()->room);
    }

    public function test_同じ教室・曜日・時限を同時に登録しようとして、後から入れる方が制約で止まると、500にならず422になる(): void
    {
        $staff = User::factory()->admin()->create();
        // 確認を通ったあと、保存する直前に、別の人が同じコマへ入れた状況をつくる
        Course::creating(function (Course $course) {
            DB::table('courses')->insert([
                'code' => 'TS902', 'name' => '横から入った授業', 'teacher' => null,
                'day' => $course->day, 'period' => $course->period, 'room' => $course->room,
                'credits' => 2, 'required' => false,
            ]);
        });

        try {
            $response = $this->actingAs($staff)->postJson('/api/courses', $this->payload());
        } finally {
            Course::flushEventListeners();
        }

        $response->assertStatus(422)->assertJsonValidationErrors('room');
    }
}
