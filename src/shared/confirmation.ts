/** A native dialog with one action and Cancel. */
export interface Confirmation {
  type: "warning" | "question" | "info";
  message: string;
  detail?: string;
  /** The button that goes ahead. */
  action: string;
  /** Cancel is the default button. */
  defaultCancel?: boolean;
}
