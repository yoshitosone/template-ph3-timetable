import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { fetchCourseDetail, submitCourse } from "../api/courses.ts";
import type { CourseDetailData, CourseFormValues, DetailState, FieldErrors } from "../api/courses.ts";
import { CourseForm } from "../components/CourseForm.tsx";
import type { TextFieldName } from "../components/CourseForm.tsx";

function CourseEditForm({ courseId, course }: { courseId: number; course: CourseDetailData }) {
  const navigate = useNavigate();
  const [values, setValues] = useState<CourseFormValues>({
    code: course.code,
    name: course.name,
    teacher: course.teacher ?? "",
    day: String(course.day),
    period: String(course.period),
    room: course.room,
    credits: String(course.credits),
    required: course.required,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const sendingRef = useRef(false);

  function handleChangeText(name: TextFieldName, value: string) {
    setValues({ ...values, [name]: value });
  }

  async function handleSubmit() {
    if (sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    setSubmitting(true);
    setMessage(null);

    const result = await submitCourse(values, courseId);

    if (result.status === "success") {
      navigate(`/courses/${courseId}`);
    } else if (result.status === "invalid") {
      setErrors(result.errors);
    } else if (result.status === "error") {
      setMessage("授業を更新できませんでした");
    } else if (result.status === "network-error") {
      setMessage("通信できませんでした");
    }

    sendingRef.current = false;
    setSubmitting(false);
  }

  return (
    <main className="p-4">
      <h1 className="mb-4 text-xl">授業を更新する</h1>
      {message !== null && <p className="mb-2 text-red-600">{message}</p>}
      <CourseForm
        values={values}
        errors={errors}
        submitting={submitting}
        submitLabel="更新する"
        onChangeText={handleChangeText}
        onChangeRequired={(value) => setValues({ ...values, required: value })}
        onSubmit={handleSubmit}
      />
    </main>
  );
}

export function CourseEditPage() {
  const { id } = useParams();
  const courseId = id !== undefined && /^\d+$/.test(id) ? Number(id) : null;
  const [detail, setDetail] = useState<DetailState>({ status: "loading" });

  useEffect(() => {
    if (courseId === null) {
      return;
    }
    let ignore = false;
    setDetail({ status: "loading" });
    fetchCourseDetail(courseId).then((state) => {
      if (!ignore) {
        setDetail(state);
      }
    });
    return () => {
      ignore = true;
    };
  }, [courseId]);

  return (
    <div>
      {courseId === null && <p className="p-4">授業が見つかりません</p>}
      {courseId !== null && detail.status === "loading" && <p className="p-4">読み込み中</p>}
      {courseId !== null && detail.status === "network-error" && <p className="p-4">通信できませんでした</p>}
      {courseId !== null && detail.status === "error" && <p className="p-4">授業を読み込めませんでした</p>}
      {courseId !== null && detail.status === "invalid-data" && <p className="p-4">授業のデータに不備があります</p>}
      {courseId !== null && detail.status === "not-found" && <p className="p-4">授業が見つかりません</p>}
      {courseId !== null && detail.status === "success" && (
        <CourseEditForm courseId={courseId} course={detail.course} />
      )}
    </div>
  );
}