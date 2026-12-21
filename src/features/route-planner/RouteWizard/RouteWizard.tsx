import { Link } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { OrderLink } from '~/components/RecordLink/RecordLink';
import { useDemoRevision } from '~/demo/demo-store';
import { routePlan, updateRouteSettings, type PlanView } from '~/demo/fleet';
import { blockingChecks } from '~/domain/route/driver-hours';
import { canGoNext, nextStep, previousStep, resolveStep, WIZARD_STEP_LABEL, wizardSteps, type WizardInput, type WizardStep } from '~/domain/route/route-wizard';
import { DeliverStep } from '~/features/route-planner/DeliverStep/DeliverStep';
import { HoursPanel } from '~/features/route-planner/HoursPanel/HoursPanel';
import { PlanList } from '~/features/route-planner/PlanList/PlanList';
import { RouteHeader } from '~/features/route-planner/RouteHeader/RouteHeader';
import { RouteMap } from '~/features/route-planner/RouteMap/RouteMap';
import { RouteMessages, useRouteMessages } from '~/features/route-planner/RouteMessages/RouteMessages';
import { RouteSettings } from '~/features/route-planner/RouteSettings/RouteSettings';
import { RouteSummary } from '~/features/route-planner/RouteSummary/RouteSummary';
import { StartPanel } from '~/features/route-planner/StartPanel/StartPanel';
import { StepBar } from '~/features/route-planner/StepBar/StepBar';
import { VehicleCheckPanel } from '~/features/route-planner/VehicleCheckPanel/VehicleCheckPanel';
import { BUTTON, PRIMARY } from '~/features/ui-classes';

const INTRO: Record<WizardStep, string> = {
  stops: 'Check today’s stops and the order you will drive them. Tap a stop for details. Change the order if you know a better way, or let the planner find the shortest.',
  breaks: 'Plan lunch and rest. Each break splits the day into sub-routes, and the UK drivers’ hours rules below must all pass.',
  check: 'Walk round the van before you set off. Every item must be OK, or not fitted for optional kit. Any defect stops the van leaving.',
  start: 'Last look before you go. Starting sends every order out for delivery.',
  deliver: 'One stop at a time. Navigate, hand over the flowers, then record what happened.',
  done: 'The round is finished.',
};

export function wizardInput(plan: PlanView): WizardInput {
  return {
    status: plan.route.status,
    stops: plan.items.filter((i) => i.type === 'stop').length,
    hasDriver: Boolean(plan.van.driverEmail),
    hoursErrors: blockingChecks(plan.checks).length,
    checkPassed: plan.vehicleCheck.state === 'passed',
  };
}

/** The driver's route as six steps with a step bar and sticky Back / Next. The step lives in the URL, so the phone's back button works. */
export function RouteWizard({ routeId, step: asked, onStep }: { routeId: number; step: WizardStep | undefined; onStep: (step: WizardStep) => void }) {
  useDemoRevision();
  const plan = routePlan(routeId);
  const [selected, setSelected] = useState<number | null>(null);
  const messages = useRouteMessages();
  if (!plan) return <p className="mt-6">This route no longer exists. <Link to="/driver" className="underline">Back To The Day Board</Link></p>;

  const input = wizardInput(plan);
  const steps = wizardSteps(input);
  const step = resolveStep(input, asked);
  const here = steps.find((s) => s.step === step);
  const back = previousStep(step);
  const next = nextStep(step);
  const go = (to: WizardStep) => { messages.run(null); setSelected(null); onStep(to); window.scrollTo({ top: 0 }); };
  const { route, van } = plan;

  const body: Record<WizardStep, () => ReactNode> = {
    stops: () => (
      <>
        <RouteSettings plan={plan} onChange={(v) => messages.run(updateRouteSettings(route.id, v))} />
        <RouteMap plan={plan} selected={selected} onSelect={setSelected} height={300} />
        <PlanList plan={plan} run={messages.run} selected={selected} onSelect={setSelected} tools={{ replan: true }} editBreaks={false} />
      </>
    ),
    breaks: () => (
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3"><PlanList plan={plan} run={messages.run} selected={selected} onSelect={setSelected} tools={{ breaks: true }} editBreaks /></div>
        <div className="min-w-0 space-y-4 lg:col-span-2"><RouteSummary plan={plan} /><HoursPanel checks={plan.checks} /></div>
      </div>
    ),
    check: () => <VehicleCheckPanel key={`${route.id}-${route.vehicleCheck?.completedAt ?? 'none'}`} route={route} van={van} run={messages.run} titled={false} />,
    start: () => (
      <div className="grid gap-6 lg:grid-cols-2">
        <RouteSummary plan={plan} />
        {route.status === 'planned' ? <StartPanel plan={plan} run={messages.run} onStarted={() => go('deliver')} /> : <p className="border-2 border-foreground p-4 font-bold">This van set off. Carry on in Deliver.</p>}
      </div>
    ),
    deliver: () => (
      <>
        <RouteMap plan={plan} selected={selected} onSelect={setSelected} height={240} />
        <DeliverStep plan={plan} focus={selected} onFocus={setSelected} run={messages.run} />
      </>
    ),
    done: () => <DaySummary plan={plan} />,
  };

  const nextAllowed = canGoNext(input, step);
  return (
    <section className="mt-6 space-y-6 pb-4">
      <RouteHeader plan={plan} view="steps" />
      <StepBar steps={steps} current={step} onStep={go} />
      <div className="space-y-2">
        <h2 className="text-2xl uppercase">{WIZARD_STEP_LABEL[step]}</h2>
        <p className="text-sm">{INTRO[step]}</p>
      </div>
      <RouteMessages error={messages.error} notice={messages.notice} />
      {plan.estimatedStops > 0 && (step === 'stops' || step === 'deliver') && <p className="border-2 border-foreground bg-blush px-4 py-2 text-sm">{plan.estimatedStops} address(es) are placed by postcode district until they are geocoded, so pins and times are approximate.</p>}
      {body[step]()}

      <div data-sticky-actions="" className="sticky bottom-0 z-30 -mx-4 space-y-2 border-t-2 border-foreground bg-background px-4 py-3">
        {here?.blocker && next && step !== 'start' && <p role="status" className="text-sm font-bold text-accent">{here.blocker}</p>}
        <div className="grid grid-cols-2 gap-2">
          {back ? <button type="button" className={BUTTON} onClick={() => go(back)}>← {WIZARD_STEP_LABEL[back]}</button> : <Link to="/driver" className={BUTTON}>← Day Board</Link>}
          {next && step !== 'start'
            ? <button type="button" className={PRIMARY} disabled={!nextAllowed} onClick={() => go(next)}>{WIZARD_STEP_LABEL[next]} →</button>
            : step === 'done' ? <Link to="/driver" className={PRIMARY}>Day Board</Link> : <span />}
        </div>
      </div>
    </section>
  );
}

/** Day Done: what happened at each door, and what needs a follow-up. */
function DaySummary({ plan }: { plan: PlanView }) {
  const stops = plan.items.filter((i) => i.type === 'stop');
  const failed = stops.filter((s) => s.status === 'FAILED');
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 border-2 border-foreground tabular-nums">
        <div className="border-r-2 border-foreground bg-primary p-4 text-primary-foreground"><dt className="text-xs font-bold uppercase">Delivered</dt><dd className="font-display text-5xl font-extrabold">{stops.filter((s) => s.status === 'DELIVERED').length}</dd></div>
        <div className={`p-4 ${failed.length ? 'bg-accent text-white' : ''}`}><dt className="text-xs font-bold uppercase">Couldn’t Deliver</dt><dd className="font-display text-5xl font-extrabold">{failed.length}</dd></div>
      </dl>
      {failed.length > 0 && (
        <section aria-labelledby="follow-up" className="space-y-2">
          <h3 id="follow-up" className="text-xl uppercase">Follow Up</h3>
          <p className="text-sm">Each failed order needs a retry date or a refund. Open it to decide.</p>
          <ul className="divide-y-2 divide-foreground border-2 border-foreground text-sm">
            {failed.map((s) => { const o = plan.orders.get(s.id); return <li key={s.id} className="px-4 py-2 break-words">{o ? <OrderLink id={o.id}><span translate="no">{o.externalRef}</span></OrderLink> : null} · {s.label}</li>; })}
          </ul>
        </section>
      )}
      <p className="text-sm">Drive back to {plan.end.label} and leave 11 hours’ rest before the next shift.</p>
    </div>
  );
}
