import type { CourseDetailData } from "../api/courses.ts";

type Props = { course: CourseDetailData };

export function CourseDetail({ course }: Props) {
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

      <h3 className="mt-3 font-bold">レビュー</h3>
      {course.reviews.length === 0 ? (
        <p>まだレビューはありません</p>
      ) : (
        <ul className="space-y-2">
          {course.reviews.map((review) => (
            <li key={review.id} className="rounded border p-2 text-sm">
              <p className="whitespace-pre-wrap">{review.body}</p>
              <p className="text-gray-600">{review.author}（{review.created_at}）</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}