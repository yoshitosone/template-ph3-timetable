import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { fetchMyEntries } from "../api/auth.ts";
import type { AuthState } from "../api/auth.ts";
import type { Review } from "../api/courses.ts";
import { postReview } from "../api/reviews.ts";

type Props = { courseId: number; initialReviews: Review[]; auth: AuthState };

const MAX_LENGTH = 500;

// この授業に承認された申請があるか。調べている間は "checking"
type ApprovedState = "checking" | boolean;

export function ReviewSection({ courseId, initialReviews, auth }: Props) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [approved, setApproved] = useState<ApprovedState>("checking");
  // 仮のレビューに付ける番号。本物の id（正の数）とぶつからないよう、負の数にする
  const [tempId, setTempId] = useState(-1);

  const me = typeof auth === "object" ? auth["logged-in"] : null;
  const meId = me === null ? null : me.id;

  // ログインしているときだけ、自分の申請を読んで「この授業が承認されているか」を調べる
  useEffect(() => {
    if (meId === null) {
      return;
    }
    let ignore = false;
    fetchMyEntries().then((result) => {
      if (ignore) {
        return;
      }
      if (result.status === "success") {
        setApproved(result.entries.some((entry) => entry.course.id === courseId && entry.status === "approved"));
      } else {
        setApproved(false);
      }
    });
    return () => {
      ignore = true;
    };
  }, [courseId, meId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (me === null || sending) {
      return;
    }
    const body = text;
    if (body.trim() === "") {
      setError("レビューを入力してください");
      return;
    }

    // 先に仮のレビューを出す（返事を待たずに、書いたものがすぐ見える）
    const temp: Review = { id: tempId, user_id: me.id, body, author: me.name, created_at: "送信中…" };
    setTempId(tempId - 1);
    setReviews((current) => [...current, temp]);
    setText("");
    setError(null);
    setSending(true);

    const result = await postReview(courseId, body);
    setSending(false);

    if (result.status === "success") {
      // 仮のレビューを、サーバーが返した本物に入れ替える
      setReviews((current) => current.map((review) => (review.id === temp.id ? result.review : review)));
      return;
    }

    // 失敗: 仮のレビューを取り除き、書いた文を入力欄に戻して、理由を出す
    setReviews((current) => current.filter((review) => review.id !== temp.id));
    setText(body);
    if (result.status === "invalid") {
      setError(result.message);
    } else if (result.status === "unauthorized") {
      setError("ログインし直してください");
    } else if (result.status === "forbidden") {
      setError("受講が承認された授業にだけレビューを書けます");
    } else {
      setError("レビューを送れませんでした。もう一度試してください");
    }
  }

  function renderWriteArea() {
    if (auth === "checking") {
      return null;
    }
    if (me === null) {
      return <p className="mt-2 text-sm">ログインするとレビューを書けます</p>;
    }
    if (reviews.some((review) => review.user_id === me.id)) {
      return <p className="mt-2 text-sm">この授業にはもうレビューを書いています</p>;
    }
    if (approved === "checking") {
      return null;
    }
    if (!approved) {
      return <p className="mt-2 text-sm">受講が承認された授業にだけレビューを書けます</p>;
    }
    return (
      <form onSubmit={handleSubmit} className="mt-2 space-y-1">
        <label htmlFor="review-body" className="block text-sm">レビュー（{MAX_LENGTH}文字まで）</label>
        <textarea
          id="review-body"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="w-full rounded border p-1"
          rows={3}
        />
        <p className="text-sm text-gray-600">{text.length} / {MAX_LENGTH}</p>
        {error !== null && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={sending} className="rounded border px-3 py-1">投稿する</button>
      </form>
    );
  }

  return (
    <>
      <h3 className="mt-3 font-bold">レビュー</h3>
      {reviews.length === 0 ? (
        <p>まだレビューはありません</p>
      ) : (
        <ul className="space-y-2">
          {reviews.map((review) => (
            <li key={review.id} className="rounded border p-2 text-sm">
              <p className="whitespace-pre-wrap">{review.body}</p>
              <p className="text-gray-600">{review.author}（{review.created_at}）</p>
            </li>
          ))}
        </ul>
      )}
      {renderWriteArea()}
    </>
  );
}
