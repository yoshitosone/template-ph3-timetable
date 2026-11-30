<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

// W12: レビューを書く・消す API（約束は docs/api/reviews.md）
class ReviewApiController extends Controller
{
    private function toArray(Review $review): array
    {
        return [
            'id' => $review->id,
            'user_id' => $review->user_id,
            'body' => $review->body,
            'author' => $review->user->name,
            'created_at' => $review->created_at,
        ];
    }

    public function store(Request $request, Course $course)
    {
        $user = $request->user();

        // 約束: 受講が承認された人だけ。承認されていなければ、本文を調べる前に 403
        $approved = $user->entries()
            ->where('course_id', $course->id)
            ->where('status', 'approved')
            ->exists();
        abort_unless($approved, 403);

        // 約束: 本文は 1〜500 文字。前後の空白は Laravel が取り除くので、空白だけは「空」と同じになり 422
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:500'],
        ]);

        // 約束: 1人が1つの授業に書けるのは1件だけ。2件目は 422
        if ($user->reviews()->where('course_id', $course->id)->exists()) {
            throw ValidationException::withMessages(['body' => ['この授業には、もうレビューを書いています']]);
        }

        $review = $user->reviews()->create([
            'course_id' => $course->id,
            'body' => $validated['body'],
        ]);

        return response()->json(['data' => $this->toArray($review->load('user'))], 201);
    }

    public function destroy(Review $review)
    {
        // 書いた本人か職員だけ。それ以外は 403（ReviewPolicy の delete）
        Gate::authorize('delete', $review);
        $review->delete();

        return response()->noContent();
    }
}
