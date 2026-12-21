import { useId, useRef } from 'react';

/** Destructive action behind a native dialog that names the consequence (interaction.mdc). */
export function ConfirmButton({ label, consequence, onConfirm, className = '' }: { label: string; consequence: string; onConfirm: () => void; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} aria-labelledby={titleId} className="m-auto max-w-sm border-2 border-foreground p-6 shadow-[6px_6px_0_var(--foreground)] backdrop:bg-foreground/40">
        <h2 id={titleId} className="text-2xl uppercase">{label}</h2>
        <p className="mt-2 text-sm">{consequence}</p>
        <form method="dialog" className="mt-4 flex gap-2">
          <button className="min-h-11 flex-1 border-2 border-foreground px-4 text-sm font-bold">Keep It</button>
          <button className="min-h-11 flex-1 border-2 border-foreground bg-accent px-4 text-sm font-bold text-white" onClick={onConfirm}>{label}</button>
        </form>
      </dialog>
    </>
  );
}
