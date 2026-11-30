import type { AuthState } from "../api/auth.ts";
import type { CourseDetailData } from "../api/courses.ts";
import { ReviewSection } from "./ReviewSection.tsx";

type Props = { course: CourseDetailData; auth: AuthState };

export function CourseDetail({ course, auth }: Props) {
  return (
    <section className="rounded border p-3">
      <h2 className="text-lg font-bold">{course.name}</h2>
      <p>教室: {course.room}</p>
      <p>担当: {course.teacher ?? "担当未定"}</p>
      <p>単位数: {course.credits}</p>

      <h3 className="mt-3 font-bold">タグ</h3>
      {course.tags.length === 0 ? (
        <p>タグはありません</p>
      ) : (
        <ul className="flex gap-2">
          {course.tags.map((tag) => (
            <li key={tag} className="rounded bg-gray-200 px-2 text-sm">{tag}</li>
          ))}
        </ul>
      )}

      <ReviewSection key={course.id} courseId={course.id} initialReviews={course.reviews} auth={auth} />
    </section>
  );
}