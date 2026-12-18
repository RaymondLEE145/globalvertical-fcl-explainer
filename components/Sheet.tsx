'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

type SheetVariant = 'right' | 'bottom' | 'center' | 'full';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  variant?: SheetVariant;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  showClose?: boolean;
  className?: string;
}

let openSheetCount = 0;

function lockPageScroll() {
  openSheetCount += 1;
  document.documentElement.classList.add('sheet-open');
}

function unlockPageScroll() {
  openSheetCount = Math.max(0, openSheetCount - 1);
  if (openSheetCount === 0) {
    document.documentElement.classList.remove('sheet-open');
  }
}

export function Sheet({
  open,
  onClose,
  titleId,
  title,
  eyebrow,
  description,
  variant = 'right',
  children,
  footer,
  closeLabel = 'Close dialog',
  showClose = true,
  className = ''
}: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    let locked = false;
    if (open) {
      if (!dialog.open) {
        try {
          dialog.showModal();
          lockPageScroll();
          locked = true;
        } catch {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }

    return () => {
      if (locked) unlockPageScroll();
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog) onClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('click', handleBackdropClick);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog ref={dialogRef} className={`sheet sheet--${variant} ${className}`.trim()} aria-labelledby={titleId}>
      <div className="sheet__panel">
        {variant === 'bottom' ? <div className="sheet__grabber" aria-hidden="true" /> : null}
        <header className="sheet__header">
          <div className="sheet__heading">
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2 id={titleId} className="sheet__title">
              {title}
            </h2>
            {description ? <p className="sheet__description">{description}</p> : null}
          </div>
          {showClose ? (
            <button type="button" className="icon-btn sheet__close" onClick={onClose} aria-label={closeLabel}>
              <CloseIcon size={20} />
            </button>
          ) : null}
        </header>
        <div className="sheet__body">{children}</div>
        {footer ? <footer className="sheet__footer">{footer}</footer> : null}
      </div>
    </dialog>
  );
}
