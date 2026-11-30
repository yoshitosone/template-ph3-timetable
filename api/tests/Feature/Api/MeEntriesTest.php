<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\TimetableEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// 自分の時間割（W9）。授業は複製したデータベースにあるものを使い、ユーザーと申請はテストの中で作る
// テストの名前は自分で決めた。中身は AI が下書きし、壊して落ちることを確かめてから採用した
class MeEntriesTest extends TestCase
{
    use DatabaseTransactions;

    public function test_学生が授業を申請すると201で申請中の行が入る(): void
    {
        $student = User::factory()->create();
        $course = Course::where('code', 'CS101')->first();

        $response = $this->actingAs($student)->postJson('/api/me/entries', ['course_id' => $course->id]);

        $response->assertCreated()->assertJsonPath('data.status', 'pending');
        $this->assertDatabaseHas('timetable_entries', [
            'user_id' => $student->id,
            'course_id' => $course->id,
            'status' => 'pending',
        ]);
    }

    public function test_学生が自分の申請を取り消すと204になり行が消える(): void
    {
        $student = User::factory()->create();
        $entry = $student->entries()->create(['course_id' => Course::where('code', 'CS101')->first()->id]);

        $response = $this->actingAs($student)->deleteJson("/api/me/entries/{$entry->id}");

        $response->assertNoContent();
        $this->assertDatabaseMissing('timetable_entries', ['id' => $entry->id]);
    }

    public function test_学生が他人の申請を取り消そうとすると403になり行が残る(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $entry = $owner->entries()->create(['course_id' => Course::where('code', 'CS101')->first()->id]);

        $response = $this->actingAs($other)->deleteJson("/api/me/entries/{$entry->id}");

        $response->assertForbidden();
        $this->assertDatabaseHas('timetable_entries', ['id' => $entry->id]);
    }

    public function test_学生が同じ授業を2回申請すると422になる(): void
    {
        $student = User::factory()->create();
        $course = Course::where('code', 'CS101')->first();
        $student->entries()->create(['course_id' => $course->id]);

        $response = $this->actingAs($student)->postJson('/api/me/entries', ['course_id' => $course->id]);

        $response->assertStatus(422);
        $this->assertSame(1, TimetableEntry::where('user_id', $student->id)->count());
    }

    public function test_学生が自分の時間割を読むと自分の申請だけ見える(): void
    {
        $student = User::factory()->create();
        $other = User::factory()->create();
        $mine = $student->entries()->create(['course_id' => Course::where('code', 'CS101')->first()->id]);
        $other->entries()->create(['course_id' => Course::where('code', 'DB210')->first()->id]);

        $response = $this->actingAs($student)->getJson('/api/me/entries');

        $response->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $mine->id);
    }
}
