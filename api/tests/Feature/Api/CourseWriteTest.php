<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// 授業の登録・更新（W8 の決まり、W10 の「だれに許すか」）。授業は複製したデータベースにあるものを使い、ユーザーはテストの中で作る
// テストの名前は自分で決めた。中身は AI が下書きし、壊して落ちることを確かめてから採用した
class CourseWriteTest extends TestCase
{
    use DatabaseTransactions;

    // 空いているコマ（金6限・D110）に入る、決まりに合った授業
    private function validPayload(array $overrides = []): array
    {
        return array_merge([
            'code' => 'TS101',
            'name' => 'テスト用の授業',
            'teacher' => null,
            'day' => 5,
            'period' => 6,
            'room' => 'D110',
            'credits' => 2,
            'required' => false,
        ], $overrides);
    }

    // ---- W8: 登録・更新の決まり ----

    public function test_職員が授業コードの形が違う授業を登録すると422になる(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->validPayload(['code' => 'abc1']));

        $response->assertStatus(422)->assertJsonValidationErrors('code');
        $this->assertDatabaseMissing('courses', ['name' => 'テスト用の授業']);
    }

    public function test_職員が授業名が101文字の授業を登録すると422になる(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->validPayload(['name' => str_repeat('あ', 101)]));

        $response->assertStatus(422)->assertJsonValidationErrors('name');
    }

    public function test_職員がroomsにない教室で登録すると422になる(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->validPayload(['room' => 'Z999']));

        $response->assertStatus(422)->assertJsonValidationErrors('room');
    }

    public function test_職員が同じ教室・曜日・時限の授業を登録すると422になる(): void
    {
        $staff = User::factory()->admin()->create();
        $existing = Course::where('code', 'CS101')->first();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->validPayload([
            'room' => $existing->room,
            'day' => $existing->day,
            'period' => $existing->period,
        ]));

        $response->assertStatus(422)->assertJsonValidationErrors('room');
        $this->assertDatabaseMissing('courses', ['code' => 'TS101']);
    }

    public function test_職員が自分自身と同じ授業コードで更新すると200になる(): void
    {
        $staff = User::factory()->admin()->create();
        $course = Course::where('code', 'CS101')->first();

        $response = $this->actingAs($staff)->patchJson("/api/courses/{$course->id}", ['code' => 'CS101', 'credits' => 3]);

        $response->assertOk();
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 3]);
    }

    public function test_職員が教室・曜日・時限を変えずに更新すると200になる(): void
    {
        $staff = User::factory()->admin()->create();
        // 初期データの木曜1限の B101 は、同じコマに複数ある。変えていないので、重なりとは見なさない
        $course = Course::where('code', 'LI140')->first();

        $response = $this->actingAs($staff)->patchJson("/api/courses/{$course->id}", [
            'room' => $course->room,
            'day' => $course->day,
            'period' => $course->period,
        ]);

        $response->assertOk();
    }

    // ---- W10: だれに許すか ----

    public function test_学生が授業を登録すると403になる(): void
    {
        $student = User::factory()->create();

        $response = $this->actingAs($student)->postJson('/api/courses', $this->validPayload());

        $response->assertForbidden();
        $this->assertDatabaseMissing('courses', ['code' => 'TS101']);
    }

    public function test_学生が授業を更新すると403になる(): void
    {
        $student = User::factory()->create();
        $course = Course::where('code', 'CS101')->first();

        $response = $this->actingAs($student)->patchJson("/api/courses/{$course->id}", ['credits' => 4]);

        $response->assertForbidden();
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => $course->credits]);
    }

    public function test_職員が授業を登録すると201になる(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->validPayload());

        $response->assertCreated();
        $this->assertDatabaseHas('courses', ['code' => 'TS101']);
    }

    public function test_職員が担当に51文字を入れて登録すると422になる(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->postJson('/api/courses', $this->validPayload(['teacher' => str_repeat('あ', 51)]));

        $response->assertStatus(422)->assertJsonValidationErrors('teacher');
    }

    public function test_未ログインの人が授業を登録すると401になる(): void
    {
        $response = $this->postJson('/api/courses', $this->validPayload());

        $response->assertUnauthorized();
        $this->assertDatabaseMissing('courses', ['code' => 'TS101']);
    }
}
