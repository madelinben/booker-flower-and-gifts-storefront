import { assertNever } from '~/utilities/assertNever';

/** The driver's day for one van, as steps taken in order. Pure rules: the UI only renders what these say. */
export const WIZARD_STEPS = ['stops', 'breaks', 'check', 'start', 'deliver', 'done'] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];
export const WIZARD_STEP_LABEL: Record<WizardStep, string> = {
  stops: 'Review Stops', breaks: 'Breaks And Hours', check: 'Vehicle Check', start: 'Start', deliver: 'Deliver', done: 'Day Done',
};

export interface WizardInput {
  status: 'planned' | 'started' | 'finished';
  stops: number;
  hasDriver: boolean;
  hoursErrors: number;
  checkPassed: boolean;
}

export interface StepState {
  step: WizardStep;
  /** Can be opened now (finished steps stay open to look back at). */
  open: boolean;
  complete: boolean;
  /** Why you cannot go past this step yet, if anything. */
  blocker: string | null;
}

/** What each step needs before the next one. Order matters: the first blocker is what the driver sees. */
export function wizardSteps(i: WizardInput): StepState[] {
  const set = i.status !== 'planned';
  return WIZARD_STEPS.map((step): StepState => {
    switch (step) {
      case 'stops': return { step, open: true, complete: i.stops > 0, blocker: i.stops > 0 ? null : 'This route has no stops. Put orders on the van from the day board.' };
      case 'breaks': return { step, open: true, complete: set || i.hoursErrors === 0, blocker: set || i.hoursErrors === 0 ? null : 'Fix the drivers’ hours problems: usually add a break.' };
      case 'check': return { step, open: true, complete: set || i.checkPassed, blocker: set || i.checkPassed ? null : 'Finish the vehicle check with no defects.' };
      case 'start': return { step, open: true, complete: set, blocker: set ? null : startBlocker(i) };
      case 'deliver': return { step, open: set, complete: i.status === 'finished', blocker: null };
      case 'done': return { step, open: i.status === 'finished', complete: i.status === 'finished', blocker: null };
      default: return assertNever(step);
    }
  });
}

function startBlocker(i: WizardInput): string | null {
  if (i.stops === 0) return 'Add stops first.';
  if (!i.hasDriver) return 'Put a driver on this van from the day board.';
  if (i.hoursErrors > 0) return 'Fix the drivers’ hours problems first.';
  if (!i.checkPassed) return 'Finish the vehicle check with no defects first.';
  return null;
}

/** Where to land: the asked-for step if it is open, otherwise where the day is up to. */
export function resolveStep(i: WizardInput, asked: WizardStep | undefined): WizardStep {
  const steps = wizardSteps(i);
  if (asked && steps.find((s) => s.step === asked)?.open) return asked;
  if (i.status === 'finished') return 'done';
  if (i.status === 'started') return 'deliver';
  return 'stops';
}

export const nextStep = (step: WizardStep): WizardStep | null => WIZARD_STEPS[WIZARD_STEPS.indexOf(step) + 1] ?? null;
export const previousStep = (step: WizardStep): WizardStep | null => WIZARD_STEPS[WIZARD_STEPS.indexOf(step) - 1] ?? null;

/** Next is allowed when the following step is open and nothing on this step blocks it. Start moves on by starting. */
export function canGoNext(i: WizardInput, step: WizardStep): boolean {
  const following = nextStep(step);
  if (!following || step === 'start') return false;
  const steps = wizardSteps(i);
  const here = steps.find((s) => s.step === step);
  const there = steps.find((s) => s.step === following);
  return Boolean(there?.open) && !here?.blocker;
}
