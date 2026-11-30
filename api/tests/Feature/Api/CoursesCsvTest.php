<?php

namespace Tests\Feature\Api;

use App\Models\Course;
use App\Models\User;
use Database\Factories\CourseFactory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

// 授業を CSV で取り出す（要望4）。約束は docs/api/courses-csv.md
// テストの名前は自分で決めた。中身は AI が下書きし、壊して落ちることを確かめてから採用した
class CoursesCsvTest extends TestCase
{
    use DatabaseTransactions;

    private function lines(string $content): array
    {
        return explode("\r\n", rtrim($content, "\r\n"));
    }

    public function test_職員が取り出すと、200で見出しと授業の行が返る(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->get('/api/courses.csv');

        $response->assertOk()->assertHeader('Content-Disposition', 'attachment; filename="courses.csv"');
        $lines = $this->lines($response->getContent());
        $this->assertSame('授業コード,授業名,担当,曜日,時限,教室,単位', $lines[0]);
        $this->assertCount(Course::count() + 1, $lines);
        // 担当が決まっていない授業（LI140）は、担当の列が空
        $this->assertContains('LI140,文学講読,,木,1,B101,2', $lines);
        // 並びは、曜日 → 時限 → 授業コード。月曜1限の2つ（CS101・EC100）は授業コード順
        $this->assertSame('CS101,プログラミング入門,前田 光,月,1,J201,2', $lines[1]);
        $this->assertSame('EC100,経済学入門,藤田 剛,月,1,A101,2', $lines[2]);
    }

    public function test_学生が取り出すと、403になる(): void
    {
        $student = User::factory()->create();

        $this->actingAs($student)->get('/api/courses.csv')->assertForbidden();
    }

    public function test_ログインしていない人が取り出すと、401になる(): void
    {
        $this->getJson('/api/courses.csv')->assertUnauthorized();
    }

    public function test_曜日を指定すると、その曜日の授業だけが返り、決まりに合わない曜日は422になる(): void
    {
        $staff = User::factory()->admin()->create();

        $response = $this->actingAs($staff)->get('/api/courses.csv?day=1');

        $response->assertOk();
        $lines = $this->lines($response->getContent());
        $this->assertCount(Course::where('day', 1)->count() + 1, $lines);
        foreach (array_slice($lines, 1) as $line) {
            $this->assertStringContainsString(',月,', $line);
        }

        $this->actingAs($staff)->getJson('/api/courses.csv?day=9')->assertStatus(422);
    }

    public function test_授業名にカンマ・ダブルクォート・改行があっても、列がずれない(): void
    {
        $staff = User::factory()->admin()->create();
        CourseFactory::new()->create(['code' => 'TS777', 'name' => "a,\"b\"\nc", 'teacher' => 'x,y']);

        $content = $this->actingAs($staff)->get('/api/courses.csv')->getContent();

        $this->assertStringContainsString("TS777,\"a,\"\"b\"\"\nc\",\"x,y\",", $content);
    }

    public function test_授業名や担当が式で始まるとき、頭に引用符が付く(): void
    {
        $staff = User::factory()->admin()->create();
        CourseFactory::new()->create(['code' => 'TS778', 'name' => '=1+1', 'teacher' => '@cmd']);
        CourseFactory::new()->create(['code' => 'TS779', 'name' => '+x', 'teacher' => '-y']);

        $content = $this->actingAs($staff)->get('/api/courses.csv')->getContent();

        $this->assertStringContainsString("TS778,'=1+1,'@cmd,", $content);
        $this->assertStringContainsString("TS779,'+x,'-y,", $content);
        $this->assertStringNotContainsString(",=1+1", $content);
    }
}
