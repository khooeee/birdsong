/** A desktop alert: a notification, or a toast where the OS refuses one. */
export type DesktopAlert = {
  title: string;
  subtitle?: string;
  body: string;
  onClick: () => void;
};
