<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Http\Resources\CourseResource;
use Illuminate\Http\Request;
use App\Http\Requests\StoreCourseRequest;
use App\Http\Requests\UpdateCourseRequest;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CourseApiController extends Controller
{
    public function index(Request $request)
    {
        $request->validate([
            'day' => 'nullable|integer|in:1,2,3,4,5',
        ]);

        $query = Course::orderBy('day')->orderBy('period')->orderBy('id');

        if ($request->filled('day')) {
            $query->where('day', $request->input('day'));
        }
        return CourseResource::collection($query->get());
    }

    public function show(Course $course)
    {
        $course->load(['tags', 'reviews.user']);
        return new CourseResource($course);
    }

    public function store(StoreCourseRequest $request)
    {
        $data = $request->validated();
        // 学部の職員が登録した授業は、その職員の学部の授業になる。教務課は、送った学部（なければ全学共通）
        $data['faculty'] = $request->user()->faculty ?? ($data['faculty'] ?? null);
        try {
            // 同時に同じコマへ入れようとしたとき、後から入れる方は DB の制約（unique）で止まる。500 にせず、422 に変えて返す
            $course = DB::transaction(fn () => Course::create($data));
        } catch (UniqueConstraintViolationException) {
            throw $this->slotTaken($data['room'], (int) $data['day'], (int) $data['period']);
        }
        return (new CourseResource($course))->response()->setStatusCode(201);
    }

    public function update(UpdateCourseRequest $request, Course $course)
    {
        $data = $request->validated();
        // 学部の職員は、授業の学部を変えられない（ここまで来るのは、変えない値を送った場合だけ）
        if ($request->user()->faculty !== null) {
            unset($data['faculty']);
        }
        $room = $data['room'] ?? $course->room;
        $day = (int) ($data['day'] ?? $course->day);
        $period = (int) ($data['period'] ?? $course->period);
        try {
            DB::transaction(fn () => $course->update($data));
        } catch (UniqueConstraintViolationException) {
            throw $this->slotTaken($room, $day, $period);
        }
        return new CourseResource($course->refresh());
    }

    // 1つずつ送ったときの重なりのエラー（StoreCourseRequest・UpdateCourseRequest）と同じ形（422・errors.room）にする
    private function slotTaken(string $room, int $day, int $period): ValidationException
    {
        $same = Course::where('room', $room)->where('day', $day)->where('period', $period)->first();
        $dayNames = ['', '月', '火', '水', '木', '金'];
        $message = $same === null
            ? "{$room} のその曜日・時限には、すでにほかの授業があります"
            : "{$same->room} の{$dayNames[$same->day]}{$same->period}にはすでに {$same->name} があります";

        return ValidationException::withMessages(['room' => [$message]]);
    }
}
