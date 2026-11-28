import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GLOSSARY } from '../content/glossary';

/** Казахское слово с подсказкой по нажатию (работает пальцем, без hover). */
export function Term({ id, children }: { id: keyof typeof GLOSSARY | string; children?: ReactNode }) {
  const entry = GLOSSARY[id];
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  if (!entry) return <>{children}</>;
  return (
    <span className="term" ref={ref}>
      <button type="button" className="term-word" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {children ?? entry.term}
      </button>
      {open && (
        <span className="term-pop" role="tooltip">
          <strong>{entry.term}</strong> — {entry.text}
        </span>
      )}
    </span>
  );
}
