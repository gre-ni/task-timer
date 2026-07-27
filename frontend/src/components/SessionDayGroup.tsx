import { AnimatePresence, motion } from "framer-motion";

import type { Session } from "../api/types";
import type { DayGroup } from "../utils/sessions";
import { formatDayLabel, formatTotal } from "../utils/time";
import { ChevronDown } from "./Icons";
import { SessionRow } from "./SessionRow";

/** One calendar day: a summary row that expands to the day's sessions. */
export function SessionDayGroup({
  group,
  expanded,
  onToggle,
  onEditSession,
  onDeleteSession,
}: {
  group: DayGroup;
  expanded: boolean;
  onToggle: () => void;
  onEditSession: (session: Session) => void;
  onDeleteSession: (session: Session) => void;
}) {
  const count = group.sessions.length;

  return (
    <div className="border-b border-line last:border-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="w-full flex items-center gap-3 py-3.5 text-left hover:bg-ink/[0.02] transition-colors -mx-4 px-4"
      >
        <ChevronDown
          width={16}
          height={16}
          className={`shrink-0 text-faint transition-transform ${
            expanded ? "" : "-rotate-90"
          }`}
        />
        <span className="font-medium flex-1 min-w-0 truncate">
          {formatDayLabel(group.iso)}
        </span>
        <span className="text-[12px] text-faint tnum">
          {count} session{count === 1 ? "" : "s"}
        </span>
        <span className="tnum font-semibold w-20 text-right">
          {formatTotal(group.totalSeconds)}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pl-7 pb-1">
              {group.sessions.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  timeOnly
                  onEdit={() => onEditSession(session)}
                  onDelete={() => onDeleteSession(session)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
