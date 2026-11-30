import type { CourseFormValues, FieldErrors, FieldName } from "../api/courses.ts";
import { DAYS, DAY_NAMES } from "../w01/timetable.ts";

export type TextFieldName = Exclude<keyof CourseFormValues, "required">;

type Props = {
  values: CourseFormValues;
  errors: FieldErrors;
  submitting: boolean;
  submitLabel: string;
  onChangeText: (name: TextFieldName, value: string) => void;
  onChangeRequired: (value: boolean) => void;
  onSubmit: () => void;
};

const PERIODS = [1, 2, 3, 4, 5, 6];

function FieldError({ id, messages }: { id: string; messages: string[] | undefined }) {
  if (messages === undefined || messages.length === 0) {
    return null;
  }
  return (
    <p id={id} className="mt-1 text-sm text-red-600">
      {messages.join(" / ")}
    </p>
  );
}

function errorId(name: FieldName): string {
  return `error-${name}`;
}

export function CourseForm({
  values,
  errors,
  submitting,
  submitLabel,
  onChangeText,
  onChangeRequired,
  onSubmit,
}: Props) {
  const inputClass = "w-full border p-1";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex max-w-md flex-col gap-3"
    >
      <div>
        <label htmlFor="code">授業コード</label>
        <input
          id="code"
          type="text"
          required
          value={values.code}
          onChange={(e) => onChangeText("code", e.target.value)}
          aria-describedby={errorId("code")}
          className={inputClass}
        />
        <FieldError id={errorId("code")} messages={errors.code} />
      </div>

      <div>
        <label htmlFor="name">授業名</label>
        <input
          id="name"
          type="text"
          required
          value={values.name}
          onChange={(e) => onChangeText("name", e.target.value)}
          aria-describedby={errorId("name")}
          className={inputClass}
        />
        <FieldError id={errorId("name")} messages={errors.name} />
      </div>

      <div>
        <label htmlFor="teacher">担当</label>
        <input
          id="teacher"
          type="text"
          value={values.teacher}
          onChange={(e) => onChangeText("teacher", e.target.value)}
          aria-describedby={errorId("teacher")}
          className={inputClass}
        />
        <FieldError id={errorId("teacher")} messages={errors.teacher} />
      </div>

      <div>
        <label htmlFor="day">曜日</label>
        <select
          id="day"
          required
          value={values.day}
          onChange={(e) => onChangeText("day", e.target.value)}
          aria-describedby={errorId("day")}
          className={inputClass}
        >
          <option value="">選んでください</option>
          {DAYS.map((d) => (
            <option key={d} value={String(d)}>{DAY_NAMES[d]}</option>
          ))}
        </select>
        <FieldError id={errorId("day")} messages={errors.day} />
      </div>

      <div>
        <label htmlFor="period">時限</label>
        <select
          id="period"
          required
          value={values.period}
          onChange={(e) => onChangeText("period", e.target.value)}
          aria-describedby={errorId("period")}
          className={inputClass}
        >
          <option value="">選んでください</option>
          {PERIODS.map((p) => (
            <option key={p} value={String(p)}>{p}限</option>
          ))}
        </select>
        <FieldError id={errorId("period")} messages={errors.period} />
      </div>

      <div>
        <label htmlFor="room">教室</label>
        <input
          id="room"
          type="text"
          required
          value={values.room}
          onChange={(e) => onChangeText("room", e.target.value)}
          aria-describedby={errorId("room")}
          className={inputClass}
        />
        <FieldError id={errorId("room")} messages={errors.room} />
      </div>

      <div>
        <label htmlFor="credits">単位</label>
        <input
          id="credits"
          type="number"
          required
          value={values.credits}
          onChange={(e) => onChangeText("credits", e.target.value)}
          aria-describedby={errorId("credits")}
          className={inputClass}
        />
        <FieldError id={errorId("credits")} messages={errors.credits} />
      </div>

      <div>
        <label htmlFor="required" className="mr-2">必修</label>
        <input
          id="required"
          type="checkbox"
          checked={values.required}
          onChange={(e) => onChangeRequired(e.target.checked)}
          aria-describedby={errorId("required")}
        />
        <FieldError id={errorId("required")} messages={errors.required} />
      </div>

      <button type="submit" disabled={submitting} className="border px-2 py-1 disabled:opacity-50">
        {submitting ? "送信中" : submitLabel}
      </button>
    </form>
  );
}
