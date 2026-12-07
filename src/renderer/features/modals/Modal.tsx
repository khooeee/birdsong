import { useLayoutEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from "react";
import "./modal.css";

type Props = Omit<ComponentPropsWithoutRef<"dialog">, "closedby" | "onClick" | "open"> & {
  ref?: RefObject<HTMLDialogElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  openOnMount?: boolean;
  dismissDisabled?: boolean;
};

export function Modal({
  ref,
  className,
  initialFocusRef,
  openOnMount = true,
  dismissDisabled = false,
  onClose,
  ...props
}: Props) {
  const internalRef = useRef<HTMLDialogElement>(null);
  const dialog = ref ?? internalRef;

  useLayoutEffect(() => {
    if (!openOnMount) return;
    dialog.current?.showModal();
    initialFocusRef?.current?.focus();
  }, [dialog, initialFocusRef, openOnMount]);

  return (
    <dialog
      {...props}
      ref={dialog}
      className={className ? `app-modal ${className}` : "app-modal"}
      closedby={dismissDisabled ? "none" : "any"}
      onClick={(event) => event.stopPropagation()}
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose?.(event);
      }}
    />
  );
}
