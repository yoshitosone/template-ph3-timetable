<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'teacher' => $this->teacher,
            'day' => $this->day,
            'period' => $this->period,
            'room' => $this->room,
            'credits' => $this->credits,
            'required' => $this->required,
            'faculty' => $this->faculty,
            'tags' => $this->whenLoaded('tags', fn () => $this->tags->pluck('name')),
            'reviews' => $this->whenLoaded('reviews', fn () => $this->reviews->map(fn ($review) => [
            'id' => $review->id,
            'user_id' => $review->user_id,
            'body' => $review->body,
            'author' => $review->user->name,
            'created_at' => $review->created_at,
        ])),
        ];
    }
}
