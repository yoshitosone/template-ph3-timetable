<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Models\Course;

class StoreCourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        // 学部の職員が、自分の学部とちがう学部（全学共通＝空も含む）を送ったときは 403
        return $this->facultyAllowed();
    }

    protected function facultyAllowed(): bool
    {
        $user = $this->user();
        if ($user->faculty === null || ! $this->has('faculty')) {
            return true;
        }

        return $this->input('faculty') === $user->faculty;
    }

    public function rules(): array
    {
        return [
            'code'     => ['required', 'string', 'regex:/^[A-Z]{2,3}[0-9]{3}$/', Rule::unique('courses', 'code')],
            'name'     => ['required', 'string', 'max:100'],
            'teacher'  => ['nullable', 'string', 'max:50'],
            'day'      => ['required', 'integer', 'between:1,5'],
            'period'   => ['required', 'integer', 'between:1,6'],
            'room'     => ['required', 'string', Rule::exists('rooms', 'code')],
            'credits'  => ['required', 'integer', 'between:1,4'],
            'required' => ['required', 'boolean'],
            'faculty'  => ['nullable', 'string', Rule::in(Course::FACULTIES)],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required'  => '授業コードを入力してください',
            'code.regex'     => '授業コードは英大文字2〜3文字と数字3桁で入力してください',
            'code.unique'    => 'この授業コードはすでに存在します',
            'name.required'  => '授業名を入力してください',
            'name.max'       => '授業名は100文字までで入力してください',
            'teacher.max'    => '担当は50文字までで入力してください',
            'day.required'   => '曜日を入力してください',
            'day.integer'    => '曜日は数字で入力してください',
            'day.between'    => '曜日は1〜5で入力してください',
            // period、room、credits、required も、同じ形で書く
            'period.required' => '時限を入力してください',
            'period.integer'  => '時限は数字で入力してください',
            'period.between'  => '時限は1〜6で入力してください',
            'room.required'   => '教室を入力してください',
            'room.string'     => '教室は文字列で入力してください',
            'room.exists'     => '指定された教室は存在しません',
            'credits.required' => '単位数を入力してください',
            'credits.integer'  => '単位数は数字で入力してください',
            'credits.between'  => '単位数は1〜4で入力してください',
            'required.required' => '必修かどうかを指定してください',
            'required.boolean'  => '必修かどうかは真偽値で指定してください',
            'faculty.in'        => '学部は「情報学部」「経済学部」のどれかにしてください',
        ];
    }

    public function after(): array
    {
        return [
            function (\Illuminate\Validation\Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }
                $dayNames = ['', '月', '火', '水', '木', '金'];
                $same = Course::where('room', $this->input('room'))
                    ->where('day', $this->input('day'))
                    ->where('period', $this->input('period'))
                    ->first();
                if ($same !== null) {
                    $validator->errors()->add('room', "{$same->room} の{$dayNames[$same->day]}{$same->period}にはすでに {$same->name} があります");
                }
            },
        ];
    }
}