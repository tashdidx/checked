"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  getTodosForDate,
  TODO_MAX_LENGTH,
  type Todo,
} from "@/lib/habits";
import { cn } from "@/lib/cn";
import {
  CheckIcon,
  ListChecksIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";

type TodoSectionProps = {
  todos: Todo[];
  dateKey: string;
  isToday: boolean;
  onAddTodo: (dateKey: string, text: string) => Promise<void> | void;
  onUpdateTodo: (todoId: string, text: string) => Promise<void> | void;
  onToggleTodo: (todoId: string) => Promise<void> | void;
  onDeleteTodo: (todoId: string) => Promise<void> | void;
};

export function TodoSection({
  todos,
  dateKey,
  isToday,
  onAddTodo,
  onUpdateTodo,
  onToggleTodo,
  onDeleteTodo,
}: TodoSectionProps) {
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const dayTodos = useMemo(
    () => getTodosForDate(todos, dateKey),
    [todos, dateKey],
  );
  const doneCount = dayTodos.filter((todo) => todo.done).length;
  const allDone = dayTodos.length > 0 && doneCount === dayTodos.length;

  function resetForm() {
    setEditingId(null);
    setText("");
    setError(null);
  }

  function startEdit(todo: Todo) {
    setEditingId(todo.id);
    setText(todo.text);
    setError(null);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ block: "nearest" });
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const trimmed = text.trim();
    if (!trimmed) {
      setError("Write the task first.");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      if (editingId) {
        await onUpdateTodo(editingId, trimmed);
      } else {
        await onAddTodo(dateKey, trimmed);
      }
      resetForm();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Couldn't save that task.",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleToggle(todoId: string) {
    setError(null);
    try {
      await onToggleTodo(todoId);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't update that task.",
      );
    }
  }

  async function handleDelete(todoId: string) {
    if (deletingId) return;
    setDeletingId(todoId);
    setError(null);
    try {
      await onDeleteTodo(todoId);
      if (editingId === todoId) resetForm();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't delete that task.",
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
            <ListChecksIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-slate-900">
              {isToday ? "Today's to-do list" : "To-do list for this day"}
            </h2>
            <p className="hidden text-[12.5px] leading-5 text-slate-500 md:block">
              Quick tasks for the day. The list starts fresh every day.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11.5px] font-semibold tabular-nums text-slate-600">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              allDone ? "bg-emerald-500" : "bg-brand",
            )}
          />
          {doneCount} / {dayTodos.length} done
        </span>
      </div>

      {dayTodos.length === 0 ? (
        <p className="px-5 py-6 text-[13px] leading-6 text-slate-400 sm:px-7">
          No tasks for {isToday ? "today" : "this day"} yet. Add a quick task
          below — tomorrow starts with a clean list.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {dayTodos.map((todo) => {
            const busy = deletingId === todo.id;
            const isEditing = editingId === todo.id;
            return (
              <li
                key={todo.id}
                className={cn(
                  "flex items-stretch transition-colors",
                  todo.done ? "bg-slate-50/60" : "hover:bg-slate-50/80",
                  isEditing ? "bg-brand-soft/40" : "",
                )}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={todo.done}
                  aria-label={`Mark ${todo.text} ${
                    todo.done ? "not done" : "done"
                  }`}
                  onClick={() => void handleToggle(todo.id)}
                  className="group flex min-w-0 flex-1 items-center gap-3.5 px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/35 sm:gap-4 md:pl-7 md:pr-3"
                >
                  <span
                    className={cn(
                      "grid h-[24px] w-[24px] shrink-0 place-items-center rounded-[8px] border-[1.5px] transition-all duration-200 group-active:scale-95",
                      todo.done
                        ? "border-brand bg-brand text-white shadow-[0_6px_14px_-7px_rgba(29,78,216,0.9)]"
                        : "border-slate-300 bg-white text-transparent group-hover:border-brand/60 group-hover:bg-brand-soft/60",
                    )}
                  >
                    <CheckIcon className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 break-words text-[14.5px] font-medium leading-6 transition-colors",
                      todo.done
                        ? "text-slate-400 line-through decoration-slate-300 decoration-[1.5px]"
                        : "text-slate-800",
                    )}
                  >
                    {todo.text}
                  </span>
                </button>

                <div className="hidden shrink-0 items-center gap-0.5 py-2 pr-6 md:flex">
                  <button
                    type="button"
                    onClick={() => startEdit(todo)}
                    aria-label={`Edit task: ${todo.text}`}
                    title="Edit task"
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-brand hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
                  >
                    <PencilIcon className="h-[15px] w-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(todo.id)}
                    disabled={busy}
                    aria-label={`Delete task: ${todo.text}`}
                    title="Delete task"
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:opacity-40"
                  >
                    <TrashIcon className="h-[15px] w-[15px]" />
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
          <label htmlFor={inputId} className="sr-only">
            {editingId ? "Edit task" : "New task"}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              if (error) setError(null);
            }}
            maxLength={TODO_MAX_LENGTH}
            autoComplete="off"
            placeholder="e.g. Reply to messages"
            className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
          />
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
            disabled={isSubmitting || !text.trim()}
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
                : "Add task"}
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
            {editingId
              ? "Update the task text, then save your changes."
              : "Tasks are only for this day and reset tomorrow."}
          </p>
        )}
      </form>
    </section>
  );
}
