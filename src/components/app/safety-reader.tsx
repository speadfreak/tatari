"use client";

import { useState, useTransition } from "react";
import { enrollCourseAction, lessonProgressAction, type SafetyState } from "@/actions/safety";
import { useT } from "@/lib/i18n";

type Lesson = { idx: number; title: string; body: string };

function Msg({ res }: { res: SafetyState }) {
  if (res?.error) return <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p>;
  if (res?.message) return <p className="mt-2 text-sm text-green">{res.message}</p>;
  return null;
}

export function CourseReader({
  courseId,
  lessons,
  initialLastIdx,
  initialCompleted,
}: {
  courseId: string;
  lessons: Lesson[];
  initialLastIdx: number;
  initialCompleted: boolean;
}) {
  const t = useT();
  const [started, setStarted] = useState(initialLastIdx >= 0 || initialCompleted);
  const [idx, setIdx] = useState(initialCompleted ? lessons.length - 1 : Math.max(0, initialLastIdx));
  const [completed, setCompleted] = useState(initialCompleted);
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();

  function enroll() {
    const fd = new FormData();
    // enrollment works by slug — re-fetch not needed; pass courseId via hidden flow
    fd.set("slug", window.location.pathname.split("/").pop() ?? "");
    start(async () => {
      const r = await enrollCourseAction(null as never, fd);
      if (!r?.error) setStarted(true);
      setRes(r);
    });
  }

  function progress(nextIdx: number, markComplete: boolean) {
    const fd = new FormData();
    fd.set("courseId", courseId);
    fd.set("lessonIdx", String(nextIdx));
    fd.set("completed", String(markComplete));
    start(async () => {
      const r = await lessonProgressAction(null as never, fd);
      if (markComplete && !r?.error) setCompleted(true);
      setIdx(Math.min(nextIdx, lessons.length - 1));
      setRes(r);
    });
  }

  if (!started) {
    return (
      <div className="rounded-2xl border border-black/10 p-6 text-center">
        <p className="text-sm text-muted">{t("safety.enrollNote")}</p>
        <button type="button" onClick={enroll} disabled={pending} className="mt-4 rounded-xl bg-gold px-6 py-2 text-sm font-semibold text-black disabled:opacity-50">
          {pending ? t("common.sending") : t("safety.startCourse")}
        </button>
        <Msg res={res} />
      </div>
    );
  }

  const lesson = lessons[idx];
  const isLast = idx === lessons.length - 1;

  return (
    <div>
      <div className="flex items-center gap-2">
        {lessons.map((l, i) => (
          <button
            key={l.idx}
            type="button"
            aria-label={`Lesson ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`h-2 flex-1 rounded-full ${i <= idx ? "bg-gold" : "bg-black/10"}`}
          />
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-black/10 p-6">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">
          {t("safety.lessonOf", { n: idx + 1, total: lessons.length })}
        </p>
        <h2 className="mt-2 font-display text-xl font-bold">{lesson.title}</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{lesson.body}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={pending || idx === 0}
            onClick={() => setIdx(idx - 1)}
            className="rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold disabled:opacity-40"
          >
            ← {t("common.back")}
          </button>
          {isLast ? (
            completed ? (
              <p className="text-sm font-semibold text-green">{t("safety.done")}</p>
            ) : (
              <button type="button" disabled={pending} onClick={() => progress(idx, true)} className="rounded-xl bg-gold px-6 py-2 text-sm font-semibold text-black disabled:opacity-50">
                {t("safety.markDone")}
              </button>
            )
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setIdx(idx + 1);
                progress(idx + 1, false);
              }}
              className="rounded-xl bg-gold px-6 py-2 text-sm font-semibold text-black disabled:opacity-50"
            >
              {t("common.next")} →
            </button>
          )}
        </div>
        <Msg res={res} />
      </div>
    </div>
  );
}
