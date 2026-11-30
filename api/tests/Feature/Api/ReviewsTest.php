<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\Review;
use App\Models\User;
use Database\Factories\TimetableEntryFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// レビューを書く・消す（W12）。約束は docs/api/reviews.md。テストの名前は約束に書いた5つを使い、
// 約束の表と手順3の答えから足した名前には、(足した) と PR に書く。中身は AI が下書きし、壊して落ちることを確かめてから採用した
class ReviewsTest extends TestCase
{
    use DatabaseTransactions;

    private function course(): Course
    {
        return Course::where('code', 'CS101')->first();
    }

    // 受講が承認された学生を作る
    private function approvedStudent(Course $course): User
    {
        $student = User::factory()->create();
        TimetableEntryFactory::new()->approved()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        return $student;
    }

    // ---- 約束に書いた5つ ----

    public function test_承認された学生が書くと、201でレビューが作られる(): void
    {
        $course = $this->course();
        $student = $this->approvedStudent($course);

        $response = $this->actingAs($student)->postJson("/api/courses/{$course->id}/reviews", ['body' => 'よい授業でした']);

        $response->assertCreated()->assertJsonPath('data.body', 'よい授業でした');
        $this->assertDatabaseHas('reviews', ['user_id' => $student->id, 'course_id' => $course->id, 'body' => 'よい授業でした']);
    }

    public function test_受講が承認されていない学生が書くと、403になる(): void
    {
        $course = $this->course();
        $student = User::factory()->create();
        // 申請中（まだ承認されていない）
        TimetableEntryFactory::new()->create(['user_id' => $student->id, 'course_id' => $course->id]);

        $response = $this->actingAs($student)->postJson("/api/courses/{$course->id}/reviews", ['body' => 'よい授業でした']);

        $response->assertForbidden();
        $this->assertDatabaseMissing('reviews', ['user_id' => $student->id]);
    }

    public function test_ログインしていない人が書くと、401になる(): void
    {
        $course = $this->course();

        $response = $this->postJson("/api/courses/{$course->id}/reviews", ['body' => 'よい授業でした']);

        $response->assertUnauthorized();
        $this->assertDatabaseMissing('reviews', ['body' => 'よい授業でした']);
    }

    public function test_本文が501文字だと、422になる(): void
    {
        $course = $this->course();
        $student = $this->approvedStudent($course);

        $response = $this->actingAs($student)->postJson("/api/courses/{$course->id}/reviews", ['body' => str_repeat('あ', 501)]);

        $response->assertStatus(422);
        $this->assertDatabaseMissing('reviews', ['user_id' => $student->id]);
    }

    public function test_他人のレビューを学生が消すと、403になる(): void
    {
        $course = $this->course();
        $owner = $this->approvedStudent($course);
        $other = User::factory()->create();
        $review = $owner->reviews()->create(['course_id' => $course->id, 'body' => 'よい授業でした']);

        $response = $this->actingAs($other)->deleteJson("/api/reviews/{$review->id}");

        $response->assertForbidden();
        $this->assertDatabaseHas('reviews', ['id' => $review->id]);
    }

    // ---- 足した名前 ----

    public function test_本文がちょうど500文字だと、201で書ける(): void
    {
        $course = $this->course();
        $student = $this->approvedStudent($course);

        $response = $this->actingAs($student)->postJson("/api/courses/{$course->id}/reviews", ['body' => str_repeat('あ', 500)]);

        $response->assertCreated();
        $this->assertDatabaseHas('reviews', ['user_id' => $student->id, 'course_id' => $course->id]);
    }

    public function test_本文が空や空白だけだと、422になる(): void
    {
        $course = $this->course();
        $student = $this->approvedStudent($course);

        foreach (['', '   ', "\n\n"] as $body) {
            $this->actingAs($student)->postJson("/api/courses/{$course->id}/reviews", ['body' => $body])->assertStatus(422);
        }
        $this->assertDatabaseMissing('reviews', ['user_id' => $student->id]);
    }

    public function test_すでに書いた授業にもう1件書くと、422になり件数は1のまま(): void
    {
        $course = $this->course();
        $student = $this->approvedStudent($course);
        $student->reviews()->create(['course_id' => $course->id, 'body' => '1件目']);

        $response = $this->actingAs($student)->postJson("/api/courses/{$course->id}/reviews", ['body' => '2件目']);

        $response->assertStatus(422);
        $this->assertSame(1, Review::where('user_id', $student->id)->where('course_id', $course->id)->count());
    }

    public function test_書いた本人が自分のレビューを消すと、204で行が消える(): void
    {
        $course = $this->course();
        $student = $this->approvedStudent($course);
        $review = $student->reviews()->create(['course_id' => $course->id, 'body' => 'よい授業でした']);

        $response = $this->actingAs($student)->deleteJson("/api/reviews/{$review->id}");

        $response->assertNoContent();
        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);
    }

    public function test_職員が他人のレビューを消すと、204で行が消える(): void
    {
        $course = $this->course();
        $owner = $this->approvedStudent($course);
        $review = $owner->reviews()->create(['course_id' => $course->id, 'body' => 'よい授業でした']);
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->deleteJson("/api/reviews/{$review->id}");

        $response->assertNoContent();
        $this->assertDatabaseMissing('reviews', ['id' => $review->id]);
    }

    public function test_ログインしていない人が消すと、401になり行が残る(): void
    {
        $course = $this->course();
        $owner = $this->approvedStudent($course);
        $review = $owner->reviews()->create(['course_id' => $course->id, 'body' => 'よい授業でした']);

        $response = $this->deleteJson("/api/reviews/{$review->id}");

        $response->assertUnauthorized();
        $this->assertDatabaseHas('reviews', ['id' => $review->id]);
    }
}
