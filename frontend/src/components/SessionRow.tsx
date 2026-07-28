import type { Session } from "../api/types";
import { formatDuration, formatTimeOfDay, formatTimestamp } from "../utils/time";
import { EditIcon, TrashIcon } from "./Icons";

export function SessionRow({
  session,
  onEdit,
  onDelete,
  /** Inside a day group the date is already the heading, so show time only. */
  timeOnly = false,
}: {
  session: Session;
  onEdit: () => void;
  onDelete: () => void;
  timeOnly?: boolean;
}) {
  const live = session.status !== "completed";
  return (
    <div className="group flex items-center gap-3 py-3 border-b border-line last:border-0">
      {/* Right-aligned with a floor rather than a fixed 96px: the old column
          truncated "12h 05m" in some fonts and wasted the space for "34s". */}
      <div className="min-w-[5.5rem] shrink-0 text-right">
        <span className="tnum font-semibold">
          {formatDuration(session.elapsed_seconds)}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm text-muted">
          {timeOnly
            ? formatTimeOfDay(session.start_time)
            : formatTimestamp(session.start_time)}
          {session.kind === "pomodoro" && (
            <span className="ml-2 text-[12px] text-faint">· pomodoro</span>
          )}
          {live && (
            <span className="ml-2 text-[12px] text-danger">· running</span>
          )}
        </div>
        {session.note && (
          <div className="text-[13px] text-ink/70 truncate">{session.note}</div>
        )}
      </div>
      {/* focus-within matters as much as hover: without it a keyboard user
          tabs into controls rendered at zero opacity, which fails 2.4.7 more
          thoroughly than having no focus style at all. */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          disabled={live}
          className="p-2 [@media(hover:none)]:p-3 rounded-lg text-muted hover:bg-ink/5 hover:text-ink disabled:opacity-30 transition-colors"
          title="Edit"
          aria-label="Edit session"
        >
          <EditIcon width={16} height={16} />
        </button>
        <button
          onClick={onDelete}
          className="p-2 [@media(hover:none)]:p-3 rounded-lg text-muted hover:bg-danger/10 hover:text-danger transition-colors"
          title="Delete"
          aria-label="Delete session"
        >
          <TrashIcon width={16} height={16} />
        </button>
      </div>
    </div>
  );
}
