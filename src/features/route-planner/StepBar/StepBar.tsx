import { WIZARD_STEP_LABEL, type StepState, type WizardStep } from '~/domain/route/route-wizard';

/**
 * Where the driver is in the day. Phones: "Step 2 of 6" plus six numbered squares; wider screens add the labels.
 * Open steps are buttons; locked ones are not. State is shown by symbol and text, never colour alone.
 */
export function StepBar({ steps, current, onStep }: { steps: StepState[]; current: WizardStep; onStep: (step: WizardStep) => void }) {
  const index = steps.findIndex((s) => s.step === current);
  return (
    <nav aria-label="Route steps" className="space-y-2">
      <p className="text-sm font-bold uppercase">Step {index + 1} of {steps.length}: {WIZARD_STEP_LABEL[current]}</p>
      <ol className="grid grid-cols-6 gap-1">
        {steps.map((s, i) => {
          const here = s.step === current;
          const mark = s.complete ? '✓' : String(i + 1);
          const tone = here ? 'bg-foreground text-background' : s.complete ? 'bg-primary text-primary-foreground' : s.open ? 'bg-background' : 'bg-background opacity-40 border-dashed';
          const state = here ? 'current step' : s.complete ? 'done' : s.open ? 'not done' : 'locked';
          const body = (
            <>
              <span aria-hidden className="font-display text-lg leading-none font-extrabold">{mark}</span>
              <span className="hidden text-[0.65rem] leading-tight font-bold uppercase sm:block">{WIZARD_STEP_LABEL[s.step]}</span>
              <span className="sr-only">{WIZARD_STEP_LABEL[s.step]}, {state}</span>
            </>
          );
          const box = `flex min-h-12 w-full flex-col items-center justify-center gap-1 border-2 border-foreground px-1 text-center ${tone}`;
          return (
            <li key={s.step}>
              {s.open && !here
                ? <button type="button" className={box} onClick={() => onStep(s.step)}>{body}</button>
                : <span className={box} aria-current={here ? 'step' : undefined}>{body}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
