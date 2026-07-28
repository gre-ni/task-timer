import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import { createContext, useContext, useId } from "react";

import { useMediaQuery } from "../hooks/useMediaQuery";
import { SearchIcon } from "./Icons";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-surface px-3.5 h-11 text-sm transition-colors focus:border-ink placeholder:text-faint";

// A <label> next to an input is not a label — it has to point at one. Field
// mints an id, hands it to its Label, and passes it down here so the control
// picks it up without every call site repeating the wiring. Without this the
// entire app's forms are unlabelled to assistive tech (WCAG 1.3.1, 4.1.2).
const FieldIdContext = createContext<string | undefined>(undefined);

export function Label({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-[13px] font-medium text-muted mb-1.5"
    >
      {children}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const fieldId = useContext(FieldIdContext);
  const { className = "", id, ...rest } = props;
  return <input id={id ?? fieldId} className={`${inputClass} ${className}`} {...rest} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fieldId = useContext(FieldIdContext);
  const { className = "", id, ...rest } = props;
  return (
    <textarea
      id={id ?? fieldId}
      className={`w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-sm transition-colors focus:border-ink placeholder:text-faint resize-none ${className}`}
      {...rest}
    />
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <FieldIdContext.Provider value={id}>
      <div>
        <Label htmlFor={id}>{label}</Label>
        {children}
      </div>
    </FieldIdContext.Provider>
  );
}

/**
 * The app's search box. One input implementation, one focus treatment — the
 * directory and the start flow each hand-rolled their own with different
 * heights, radii and focus colours.
 *
 * The placeholder shortens on narrow screens rather than being clipped
 * mid-word, which is what "Search projects…" did at 320px.
 */
export function SearchInput({
  placeholder,
  shortPlaceholder,
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  placeholder: string;
  shortPlaceholder: string;
}) {
  const narrow = useMediaQuery("(max-width: 639px)");
  return (
    <div className="relative flex-1">
      <SearchIcon
        width={18}
        height={18}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint pointer-events-none"
      />
      <TextInput
        type="search"
        placeholder={narrow ? shortPlaceholder : placeholder}
        className={`rounded-full pl-10 pr-4 ${className}`}
        {...rest}
      />
    </div>
  );
}
