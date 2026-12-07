"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { claudeLink } from "@/lib/claude-link";
import type { LessonTopic } from "@/lib/learn/lessons";
import { Card, SectionTitle, buttonClass, cx } from "./ui";

export interface LearnItem {
  id: string;
  topic: LessonTopic;
  title: string;
  text: string;
  /** Slug of the longer article behind this lesson ("Mehr erfahren"). */
  article?: string | null;
}

const TOPICS: LessonTopic[] = ["nutrition", "strength", "endurance", "recovery"];
const TOPIC_KEY = "visely.learn.topic";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
function readTopic(): LessonTopic | null {
  try {
    const v = localStorage.getItem(TOPIC_KEY);
    return (TOPICS as string[]).includes(v ?? "") ? (v as LessonTopic) : null;
  } catch {
    return null;
  }
}
function saveTopic(v: LessonTopic | null) {
  try {
    if (v) localStorage.setItem(TOPIC_KEY, v);
    else localStorage.removeItem(TOPIC_KEY);
  } catch {}
  listeners.forEach((fn) => fn());
}

/**
 * "Wissen des Tages": one short lesson a day, picked for the user's sport and
 * goal, or from a topic they choose (kept on this phone). "Next" shows another
 * one; the Claude button lets the user's own Claude apply it to their data.
 */
export function LearnCard({ items, forYou, day }: { items: LearnItem[]; forYou: string[]; day: number }) {
  const { t } = useI18n();
  const topic = useSyncExternalStore(subscribe, readTopic, () => null);
  const [offset, setOffset] = useState(0);
  const list = topic ? items.filter((i) => i.topic === topic) : forYou.map((id) => items.find((i) => i.id === id)).filter((i): i is LearnItem => !!i);
  if (!list.length) return null;
  const lesson = list[(((day + offset) % list.length) + list.length) % list.length];
  const choose = (v: LessonTopic | null) => {
    saveTopic(v);
    setOffset(0);
  };
  const chip = (active: boolean) => cx("shrink-0 rounded-full px-2.5 py-1 text-xs transition", active ? "bg-accent text-accent-ink" : "bg-surface-2 text-muted hover:text-text");

  return (
    <Card>
      <SectionTitle>
        <span className="inline-flex items-center gap-2">
          <BookOpen className="size-4 text-accent" /> {t.learn.title}
        </span>
      </SectionTitle>
      <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label={t.learn.topicLabel}>
        <button type="button" role="tab" aria-selected={!topic} className={chip(!topic)} onClick={() => choose(null)}>
          {t.learn.forYou}
        </button>
        {TOPICS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={topic === k} className={chip(topic === k)} onClick={() => choose(k)}>
            {t.learn.topics[k]}
          </button>
        ))}
      </div>
      <p className="text-xs uppercase tracking-wide text-faint">{t.learn.topics[lesson.topic]}</p>
      <p className="mt-0.5 font-medium leading-snug">{lesson.title}</p>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{lesson.text}</p>
      {lesson.article && (
        <Link href={`/nutrition/recipes/wissen/${lesson.article}`} className="mt-1.5 inline-flex items-center gap-0.5 text-sm font-medium text-accent">
          {t.learn.more} <ChevronRight className="size-4" />
        </Link>
      )}
      <div className="mt-3 flex gap-2">
        <a
          href={claudeLink(fmt(t.learn.prompt, { title: lesson.title, text: lesson.text }))}
          target="_blank"
          rel="noreferrer"
          className={cx(buttonClass("secondary", "sm"), "flex-1 gap-1.5 whitespace-nowrap")}
        >
          <Sparkles className="size-4" /> {t.learn.ask}
        </a>
        <button type="button" className={cx(buttonClass("ghost", "sm"), "shrink-0 gap-1")} onClick={() => setOffset((o) => o + 1)}>
          {t.learn.next} <ChevronRight className="size-4" />
        </button>
      </div>
      <p className="mt-2 text-xs text-faint">{t.learn.hint}</p>
    </Card>
  );
}
