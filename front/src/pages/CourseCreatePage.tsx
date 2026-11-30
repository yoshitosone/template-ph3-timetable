import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { submitCourse } from "../api/courses.ts";
import type { CourseFormValues, FieldErrors } from "../api/courses.ts";
import { CourseForm } from "../components/CourseForm.tsx";
import type { TextFieldName } from "../components/CourseForm.tsx";

const EMPTY_VALUES: CourseFormValues = {
  code: "",
  name: "",
  teacher: "",
  day: "",
  period: "",
  room: "",
  credits: "",
  required: false,
};

export function CourseCreatePage() {
  const navigate = useNavigate();
  const [values, setValues] = useState<CourseFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // state は、次の描画まで変わらないので、3回続けて押されても1回だけ送るための印
  const sendingRef = useRef(false);

  function handleChangeText(name: TextFieldName, value: string) {
    // ① values の name の所だけ value にして、setValues する
    setValues({ ...values, [name]: value });
  }

  async function handleSubmit() {
    if (sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    setSubmitting(true);
    setMessage(null);

    const result = await submitCourse(values);

    // ② result.status で分ける
    //    success        → navigate(`/courses/${result.id}`)
    //    invalid        → setErrors(result.errors)   (送るたびに置き換える)
    //    error          → setMessage("____")
    //    network-error  → setMessage("____")
    if (result.status === "success") {
      navigate(`/courses/${result.id}`);
    } else if (result.status === "invalid") {
      setErrors(result.errors);
    } else if (result.status === "error") {
      setMessage("授業を登録できませんでした");
    } else if (result.status === "network-error") {
      setMessage("通信できませんでした");
    }

    sendingRef.current = false;
    setSubmitting(false);
  }

  return (
    <main className="p-4">
      <h1 className="mb-4 text-xl">授業を登録する</h1>
      {message !== null && <p className="mb-2 text-red-600">{message}</p>}
      <CourseForm
        values={values}
        errors={errors}
        submitting={submitting}
        submitLabel="登録する"
        onChangeText={handleChangeText}
        onChangeRequired={(value) => setValues({ ...values, required: value })}
        onSubmit={handleSubmit}
      />
    </main>
  );
}