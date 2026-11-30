<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Http\Resources\CourseResource;
use Illuminate\Http\Request;
use App\Http\Requests\StoreCourseRequest;
use App\Http\Requests\UpdateCourseRequest;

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
        $course = Course::create($request->validated());
        return (new CourseResource($course))->response()->setStatusCode(201);
    }

    public function update(UpdateCourseRequest $request, Course $course)
    {
        $course->update($request->validated());
        return new CourseResource($course->refresh());
    }
}