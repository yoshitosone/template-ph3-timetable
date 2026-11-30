<?php

namespace App\Http\Controllers;

use App\Http\Resources\CourseResource;
use App\Models\TimetableEntry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

// W9: ログイン中の人の時間割。「だれの申請か」は、送られた値ではなくログインで決める
class MeEntryApiController extends Controller
{
    // 返す形: 申請の id・status・course（W5 の一覧と同じ形）
    private function toArray(TimetableEntry $entry): array
    {
        return [
            'id' => $entry->id,
            'status' => $entry->status,
            'course' => new CourseResource($entry->course),
        ];
    }

    public function index(Request $request)
    {   
        // ⑥ ログイン中の人の行だけを、授業と一緒に読む（User モデルの、申請の行へのつながり）
        $entries = $request->user()->entries()->with('course')->get();

        return response()->json(['data' => $entries->map(fn ($entry) => $this->toArray($entry))]);
    }

    public function store(Request $request)
    {
        $request->validate(
            [
                'course_id' => [
                    'required',
                    'integer',
                    'exists:courses,id',
                    // ⑦ 同じ人が同じ授業に2回申請できない（user_id の絞り込みは、ログイン中の人の id）
                    Rule::unique('timetable_entries', 'course_id')->where('user_id', $request->user()->id),
                ],
            ],
            ['course_id.*' => '授業を一覧から選んでください（すでに申請済みの授業は選べません）']
        );

        // ⑧ user_id は受け取らず、ログイン中の人のつながりから作る（status は列の既定値 pending）
        $entry = $request->user()->entries()->create(['course_id' => $request->input('course_id')]);

        return response()->json(['data' => $this->toArray($entry->refresh()->load('course'))], 201);
    }

    public function destroy(int $id)
    {
        $entry = TimetableEntry::findOrFail($id);
        // ⑨ 持ち主でなければ 403 で止める（TimetableEntryPolicy の delete を使う）
        Gate::authorize('delete', $entry);
        $entry->delete();

        return response()->noContent();
    }
}
