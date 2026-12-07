import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { cn } from '../../lib/utils';
import Button from './button';

const AlertDialogContext = createContext(null);

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const AlertDialog = ({
  open = false,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'default',
  onConfirm,
  onCancel,
  className,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!open) return undefined;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const dialog = dialogRef.current;
    const cancelButton = dialog?.querySelector('[data-alert-dialog-cancel]');
    (cancelButton || dialog?.querySelector(FOCUSABLE_SELECTOR))?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancelRef.current?.();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;

      const focusables = [...dialog.querySelectorAll(FOCUSABLE_SELECTOR)];
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancelRef.current?.();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground shadow-lg',
          className
        )}
      >
        <h2 id={titleId} className="text-lg font-semibold leading-none tracking-tight">
          {title || 'Are you sure?'}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-2 text-sm text-muted-foreground">
            {description}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {cancelLabel && (
            <Button variant="outline" onClick={onCancel} data-alert-dialog-cancel>
              {cancelLabel}
            </Button>
          )}
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

const AlertDialogProvider = ({ children }) => {
  const [dialog, setDialog] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback((options) => {
    resolveRef.current?.(false);

    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setDialog(typeof options === 'string' ? { title: options } : options || {});
    });
  }, []);

  const close = useCallback((result) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setDialog(null);
    resolve?.(result);
  }, []);

  return (
    <AlertDialogContext.Provider value={confirm}>
      {children}
      <AlertDialog
        open={Boolean(dialog)}
        {...dialog}
        onConfirm={() => close(true)}
        onCancel={() => close(false)}
      />
    </AlertDialogContext.Provider>
  );
};

const useAlertDialog = () => {
  const confirm = useContext(AlertDialogContext);
  if (!confirm) {
    throw new Error('useAlertDialog must be used within an AlertDialogProvider');
  }
  return confirm;
};

export default AlertDialog;
export { AlertDialogProvider, useAlertDialog };
