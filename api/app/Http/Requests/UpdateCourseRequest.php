<?php

namespace App\Http\Requests;

use App\Models\Course;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateCourseRequest extends StoreCourseRequest
{
    public function authorize(): bool
    {
        // 自分の学部の授業だけ（他学部・全学共通は 403）。学部を変えようとしても 403
        return $this->user()->canManageCourse($this->route('course')) && $this->facultyAllowed();
    }

    public function rules(): array
    {
        $course = $this->route('course');

        // 教室を変えるときだけ、rooms にあるかを確かめる
        $roomRules = ['sometimes', 'required', 'string'];
        if ($this->input('room') !== $course->room) {
            $roomRules[] = Rule::exists('rooms', 'code');
        }

        return [
            'code'     => ['sometimes', 'required', 'string', 'regex:/^[A-Z]{2,3}[0-9]{3}$/', Rule::unique('courses', 'code')->ignore($course)],
            'name'     => ['sometimes', 'required', 'string', 'max:100'],
            'teacher'  => ['sometimes', 'nullable', 'string', 'max:50'],
            'day'      => ['sometimes', 'required', 'integer', 'between:1,5'],
            'period'   => ['sometimes', 'required', 'integer', 'between:1,6'],
            'credits'  => ['sometimes', 'required', 'integer', 'between:1,4'],
            'required' => ['sometimes', 'required', 'boolean'],
            'room'     => $roomRules,
            'faculty'  => ['sometimes', 'nullable', 'string', Rule::in(Course::FACULTIES)],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }
                $course = $this->route('course');
                $room   = $this->input('room', $course->room);
                $day    = (int) $this->input('day', $course->day);
                $period = (int) $this->input('period', $course->period);

                // ① room、day、period の3つとも、今の値と同じなら、調べない(return)
                if ($room === $course->room && $day === $course->day && $period === $course->period) {
                    return;
                }
                // ② 自分自身(id)を除いて、同じ room・day・period の授業を探す
                $same = Course::where('room', $room)
                    ->where('day', $day)
                    ->where('period', $period)
                    ->where('id', '<>', $course->id)
                    ->first();
                if ($same !== null) {
                    $dayNames = ['', '月', '火', '水', '木', '金'];
                    $validator->errors()->add('room', "{$same->room} の{$dayNames[$same->day]}{$same->period}にはすでに {$same->name} があります");
                }
            },
        ];
    }
}