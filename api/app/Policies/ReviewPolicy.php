<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    // レビューを消せるのは、書いた本人か、教務課の職員
    public function delete(User $user, Review $review): bool
    {
        return $user->id == $review->user_id || $user->is_admin;
    }
}
