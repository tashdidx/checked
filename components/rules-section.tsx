"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  formatHabitTime,
  sortHabitsByTime,
  type Habit,
  type Rule,
  type RuleDraft,
} from "@/lib/habits";
import { GripIcon, PencilIcon, PlusIcon, RulesIcon, TrashIcon } from "./icons";

type RulesSectionProps = {
  habits: Habit[];
  rules: Rule[];
  onAddRule: (draft: RuleDraft) => Promise<void> | void;
  onUpdateRule: (ruleId: string, draft: RuleDraft) => Promise<void> | void;
  onReorderRules: (orderedIds: string[]) => Promise<void> | void;
  onDeleteRule: (ruleId: string) => Promise<void> | void;
};

export function RulesSection({
  habits,
  rules,
  onAddRule,
  onUpdateRule,
  onReorderRules,
  onDeleteRule,
}: RulesSectionProps) {
  const [text, setText] = useState("");
  const [habitId, setHabitId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const draggingIdRef = useRef<string | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const textId = useId();
  const habitSelectId = useId();

  const sortedHabits = useMemo(() => sortHabitsByTime(habits), [habits]);
  const habitById = useMemo(
    () => new Map(habits.map((habit) => [habit.id, habit])),
    [habits],
  );

  function resetForm() {
    setEditingId(null);
    setText("");
    setHabitId("");
    setError(null);
  }

  function startEdit(rule: Rule) {
    setEditingId(rule.id);
    setText(rule.text);
    setHabitId(rule.habitId && habitById.has(rule.habitId) ? rule.habitId : "");
    setError(null);
    requestAnimationFrame(() => {
      textInputRef.current?.focus();
      textInputRef.current?.scrollIntoView({ block: "nearest" });
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const trimmed = text.trim();
    if (!trimmed) {
      setError("Write the rule first.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    const draft: RuleDraft = {
      text: trimmed,
      ...(habitId ? { habitId } : {}),
    };
    try {
      if (editingId) {
        await onUpdateRule(editingId, draft);
      } else {
        await onAddRule(draft);
      }
      resetForm();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Couldn't add that rule.",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleDragStart(ruleId: string, event: DragEvent<HTMLSpanElement>) {
    draggingIdRef.current = ruleId;
    setDraggingId(ruleId);
    setError(null);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", ruleId);
  }

  function handleDragEnd() {
    draggingIdRef.current = null;
    setDraggingId(null);
    setDragOverId(null);
  }

  function handleDrop(targetId: string, event: DragEvent<HTMLLIElement>) {
    event.preventDefault();
    const sourceId = draggingIdRef.current;
    draggingIdRef.current = null;
    setDraggingId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId) return;

    const ids = rules.map((rule) => rule.id);
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;

    const nextIds = [...ids];
    const [movedId] = nextIds.splice(from, 1);
    nextIds.splice(to, 0, movedId);
    setError(null);
    void Promise.resolve(onReorderRules(nextIds)).catch((failure) => {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't reorder the rules.",
      );
    });
  }

  async function handleDelete(ruleId: string) {
    if (deletingId) return;
    setDeletingId(ruleId);
    setError(null);
    try {
      await onDeleteRule(ruleId);
      if (editingId === ruleId) resetForm();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't delete that rule.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rise-in overflow-hidden rounded-[26px] border border-black/[0.06] bg-white shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
            <RulesIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-slate-900">
              Rules
            </h2>
            <p className="hidden text-[12.5px] leading-5 text-slate-500 md:block">
              Standards to keep the day on track. Link one to a habit if
              it&apos;s specific to it.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold tabular-nums text-slate-600">
          {rules.length} {rules.length === 1 ? "rule" : "rules"}
        </span>
      </div>

      {rules.length === 0 ? (
        <p className="px-5 py-6 text-[13px] leading-6 text-slate-400 sm:px-7">
          No rules yet. Add a general rule below, or pick a habit to tie a rule
          to it.
        </p>
      ) : (
        <ul className="space-y-1 px-5 py-4 sm:px-7 sm:py-5">
          {rules.map((rule) => {
            const habit = rule.habitId ? habitById.get(rule.habitId) : undefined;
            const busy = deletingId === rule.id;
            const isEditing = editingId === rule.id;
            const isDragging = draggingId === rule.id;
            const isDropTarget =
              dragOverId === rule.id &&
              Boolean(draggingId) &&
              draggingId !== rule.id;
            return (
              <li
                key={rule.id}
                onDragOver={(event) => {
                  if (!draggingIdRef.current) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (dragOverId !== rule.id) setDragOverId(rule.id);
                }}
                onDrop={(event) => handleDrop(rule.id, event)}
                className={
                  "flex items-start gap-2 rounded-xl px-1 py-2 transition-colors " +
                  (isEditing ? "bg-brand-soft/50 " : "") +
                  (isDragging ? "opacity-40 " : "") +
                  (isDropTarget
                    ? "bg-brand-soft/40 ring-1 ring-inset ring-brand/20 "
                    : isEditing
                      ? ""
                      : "hover:bg-slate-50/70")
                }
              >
                <span
                  draggable
                  onDragStart={(event) => handleDragStart(rule.id, event)}
                  onDragEnd={handleDragEnd}
                  title="Drag to reorder"
                  aria-label="Drag to reorder rule"
                  className="mt-0.5 grid h-6 w-5 shrink-0 cursor-grab place-items-center rounded-md text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-500 active:cursor-grabbing"
                >
                  <GripIcon className="h-4 w-4" />
                </span>
                <span
                  aria-hidden="true"
                  className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand/70"
                />
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[13.5px] leading-6 text-slate-700">
                  {habit ? (
                    <span className="font-semibold text-slate-900">
                      {habit.time ? (
                        <span className="mr-1.5 inline-block align-[1px] rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-tight text-brand ring-1 ring-brand/10">
                          {formatHabitTime(habit)}
                        </span>
                      ) : null}
                      {habit.name} :{" "}
                    </span>
                  ) : null}
                  {rule.text}
                </span>
                <div className="hidden shrink-0 items-center gap-0.5 md:flex">
                  <button
                    type="button"
                    onClick={() => startEdit(rule)}
                    aria-label={`Edit rule: ${rule.text}`}
                    title="Edit rule"
                    className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white hover:text-brand hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
                  >
                    <PencilIcon className="h-[14px] w-[14px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(rule.id)}
                    disabled={busy}
                    aria-label={`Delete rule: ${rule.text}`}
                    title="Delete rule"
                    className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:opacity-40"
                  >
                    <TrashIcon className="h-[14px] w-[14px]" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 sm:px-7"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor={textId} className="sr-only">
            Rule text
          </label>
          <input
            ref={textInputRef}
            id={textId}
            type="text"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              if (error) setError(null);
            }}
            maxLength={300}
            autoComplete="off"
            placeholder="e.g. Strictly pray 4 raqat and take time"
            className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
          />
          <label htmlFor={habitSelectId} className="sr-only">
            Rule applies to habit (optional)
          </label>
          <select
            id={habitSelectId}
            value={habitId}
            onChange={(event) => {
              setHabitId(event.target.value);
              if (error) setError(null);
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-700 outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10 sm:w-[200px]"
          >
            <option value="">General rule</option>
            {sortedHabits.map((habit) => (
              <option key={habit.id} value={habit.id}>
                {habit.time ? `${formatHabitTime(habit)} · ` : ""}
                {habit.name}
              </option>
            ))}
          </select>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              disabled={isSubmitting}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:opacity-60"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(29,78,216,0.9)] transition-all hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {editingId ? (
              <PencilIcon className="h-4 w-4" />
            ) : (
              <PlusIcon className="h-4 w-4" strokeWidth={2.4} />
            )}
            {isSubmitting
              ? editingId
                ? "Saving…"
                : "Adding…"
              : editingId
                ? "Save changes"
                : "Add rule"}
          </button>
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-2 text-[12px] font-medium leading-5 text-red-600"
          >
            {error}
          </p>
        ) : (
          <p className="mt-2 text-[11.5px] leading-5 text-slate-400">
            Leave the dropdown on General rule for a rule that applies to
            everything.
          </p>
        )}
      </form>
    </section>
  );
}
