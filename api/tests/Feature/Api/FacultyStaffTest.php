<?php

namespace Tests\Feature\Api;

use App\Models\Announcement;
use App\Models\Course;
use App\Models\Review;
use App\Models\TimetableEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// 学部ごとに編集できる職員を分ける（要望5）。約束は docs/api/faculty-staff.md
// テストの名前は自分で決めた（5〜10番は、守りを全部テストにするため、候補から選んだ）。中身は AI が下書きし、壊して落ちることを確かめてから採用した
class FacultyStaffTest extends TestCase
{
    use DatabaseTransactions;

    private function info(): User
    {
        return User::factory()->staff('情報学部')->create();
    }

    private function course(string $code): Course
    {
        return Course::where('code', $code)->first();
    }

    public function test_学部の職員が自分の学部の授業を更新すると、200になる(): void
    {
        $course = $this->course('CS101'); // 情報学部

        $response = $this->actingAs($this->info())->patchJson("/api/courses/{$course->id}", ['credits' => 3]);

        $response->assertOk();
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => 3]);
    }

    public function test_学部の職員が全学共通の授業を更新すると、403になる(): void
    {
        $course = $this->course('EN101'); // 全学共通

        $response = $this->actingAs($this->info())->patchJson("/api/courses/{$course->id}", ['credits' => 3]);

        $response->assertForbidden();
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => $course->credits]);
    }

    public function test_学部の職員が授業の学部を変えようとすると、403になる(): void
    {
        $course = $this->course('CS101');

        foreach (['経済学部', null] as $faculty) {
            $this->actingAs($this->info())->patchJson("/api/courses/{$course->id}", ['faculty' => $faculty])->assertForbidden();
        }
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'faculty' => '情報学部']);
    }

    public function test_教務課が全学共通の授業を更新すると、200になる(): void
    {
        $course = $this->course('EN101');

        $response = $this->actingAs(User::factory()->admin()->create())->patchJson("/api/courses/{$course->id}", ['credits' => 2]);

        $response->assertOk();
    }

    public function test_学部の職員が他学部の授業を更新すると、403になる(): void
    {
        $course = $this->course('EC100'); // 経済学部

        $response = $this->actingAs($this->info())->patchJson("/api/courses/{$course->id}", ['credits' => 3]);

        $response->assertForbidden();
        $this->assertDatabaseHas('courses', ['id' => $course->id, 'credits' => $course->credits]);
    }

    public function test_学部の職員が授業を登録すると、その学部の授業になる(): void
    {
        $response = $this->actingAs($this->info())->postJson('/api/courses', [
            'code' => 'TS903', 'name' => 'テスト用の授業', 'teacher' => null,
            'day' => 1, 'period' => 6, 'room' => 'J302', 'credits' => 2, 'required' => false,
        ]);

        $response->assertCreated()->assertJsonPath('data.faculty', '情報学部');
        $this->assertDatabaseHas('courses', ['code' => 'TS903', 'faculty' => '情報学部']);
    }

    public function test_学部の職員が他学部の申請を承認しようとすると、403になる(): void
    {
        $student = User::factory()->create();
        $entry = $student->entries()->create(['course_id' => $this->course('EC100')->id]); // 経済学部

        $this->actingAs($this->info())->post("/admin/entries/{$entry->id}/approve")->assertForbidden();

        $this->assertSame('pending', TimetableEntry::find($entry->id)->status);
    }

    public function test_学部の職員が他学部のレビューを消そうとすると、403になる(): void
    {
        $course = $this->course('EC100');
        $review = User::factory()->create()->reviews()->create(['course_id' => $course->id, 'body' => 'よい授業でした']);

        $this->actingAs($this->info())->deleteJson("/api/reviews/{$review->id}")->assertForbidden();

        $this->assertDatabaseHas('reviews', ['id' => $review->id]);
    }

    public function test_学部の職員が他学部の授業にお知らせを出そうとすると、403になる(): void
    {
        $course = $this->course('EC100');

        $this->actingAs($this->info())
            ->post("/admin/courses/{$course->id}/announcements", ['title' => 'お知らせ', 'body' => '本文'])
            ->assertForbidden();

        $this->assertSame(0, Announcement::where('course_id', $course->id)->count());
    }

    public function test_学部の職員がCSVを取り出そうとすると、403になる(): void
    {
        $this->actingAs($this->info())->get('/api/courses.csv')->assertForbidden();
    }
}
