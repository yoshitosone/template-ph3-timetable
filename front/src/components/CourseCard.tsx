import type { Course } from "../types.ts";

type Props = { course: Course; onSelect?: (id: number) => void };

export function CourseCard({ course, onSelect }: Props) {
  const content = (
    <>
      <p className="font-bold">{course.name}</p>
      <p>{course.room}</p>
      <p>{course.teacher ?? "担当未定"}</p>
      {course.required && <span className="text-red-600">必修</span>}
    </>
  );

  if (onSelect === undefined) {
    return <div className="rounded border p-1 text-xs">{content}</div>;
  }
  return (
    <button
      type="button"
      onClick={() => onSelect(course.id)}
      className="block w-full rounded border p-1 text-left text-xs hover:bg-gray-100"
    >
      {content}
    </button>
  );
}