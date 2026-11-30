<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    // レビューを消せるのは、書いた本人か、その授業を扱える職員（教務課はどの授業も、学部の職員は自分の学部の授業だけ）
    public function delete(User $user, Review $review): bool
    {
        return $user->id == $review->user_id || $user->canManageCourse($review->course);
    }
}
