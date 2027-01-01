import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "onChange" | "className" | "title"> & {
  /** Hears whether the box is now checked. */
  onChange: (checked: boolean) => void;
  /** Dims the row, for a choice that can't be used. */
  unavailable?: boolean;
  /** Both show over the whole row. */
  title?: string;
  tooltip?: string;
  children: ReactNode;
};

/** A checkbox with its label on the right, for modals and Settings. Other props go to the checkbox. */
export function CheckField({ onChange, unavailable, title, tooltip, children, ...input }: Props) {
  return (
    <label className={unavailable ? "modal-check unavailable" : "modal-check"} title={title} data-tooltip={tooltip}>
      <input {...input} type="checkbox" onChange={(event) => onChange(event.target.checked)} />
      {children}
    </label>
  );
}
