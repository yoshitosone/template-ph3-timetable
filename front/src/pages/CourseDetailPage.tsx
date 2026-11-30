import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import { isAdmin } from "../api/auth.ts";
import { fetchCourseDetail } from "../api/courses.ts";
import type { DetailState } from "../api/courses.ts";
import { CourseDetail } from "../components/CourseDetailData.tsx";
import type { LayoutContext } from "./Layout.tsx";

export function CourseDetailPage() {
  const { id } = useParams();
  const { auth } = useOutletContext<LayoutContext>();
  const [detail, setDetail] = useState<DetailState>({ status: "loading" });

  // 数字だけの id は数にする。それ以外(undefined、"abc"、"1.5"、"-1" など)は null
  const courseId = id !== undefined && /^\d+$/.test(id) ? Number(id) : null;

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
    <main className="p-4">
      <Link to="/courses" className="underline">一覧へ戻る</Link>
      {courseId !== null && detail.status === "success" && isAdmin(auth) && (
        <Link to={`/courses/${courseId}/edit`} className="ml-4 underline">この授業を更新する</Link>
      )}
      {courseId === null && <p>授業が見つかりません</p>}
      {courseId !== null && detail.status === "loading" && <p>読み込み中</p>}
      {courseId !== null && detail.status === "network-error" && <p>通信できませんでした</p>}
      {courseId !== null && detail.status === "error" && <p>授業を読み込めませんでした</p>}
      {courseId !== null && detail.status === "invalid-data" && <p>授業のデータに不備があります</p>}
      {courseId !== null && detail.status === "not-found" && <p>授業が見つかりません</p>}
      {courseId !== null && detail.status === "success" && <CourseDetail course={detail.course} auth={auth} />}
    </main>
  );
}