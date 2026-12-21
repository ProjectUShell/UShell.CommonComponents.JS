import React, { useEffect, useRef } from 'react'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import Stepper from '../controls/Stepper'
import { cx } from '../controls/controlStyles'
import { UseWizardOptions, WizardController, useWizard } from './useWizard'
import WizardSummary from './WizardSummary'

export interface WizardLabels {
  next: string
  back: string
  skip: string
  finish: string
  cancel: string
}

export interface WizardViewProps<T = any> {
  /** stepper above (default) or left of the content */
  orientation?: 'horizontal' | 'vertical'
  /** texts of the buttons */
  labels?: Partial<WizardLabels>
  /** shown when everything is done (default: a short message) */
  finishedContent?: React.ReactNode | ((wizard: WizardController<T>) => React.ReactNode)
  /** asks before the page is left with entries that are not stored (default true) */
  warnOnUnload?: boolean
  /** level of the step title (default 3) */
  headingLevel?: 2 | 3 | 4
  'aria-label'?: string
  className?: string
}

export interface WizardProps<T = any> extends Partial<UseWizardOptions<T>>, WizardViewProps<T> {
  /** state of an own `useWizard` (then the options of this component are ignored) */
  wizard?: WizardController<T>
}

const defaultLabels: WizardLabels = {
  next: 'Next',
  back: 'Back',
  skip: 'Skip',
  finish: 'Finish',
  cancel: 'Cancel',
}

const invalidSelector = '[aria-invalid="true"]:not([disabled])'

/**
 * Leads through a longer entry step by step: stepper, content, Back / Next / Finish. Every step is
 * checked before the next one opens. For records of a data source use `DataSourceWizard`.
 *
 * @example
 * <Wizard
 *   initialValues={{ name: '' }}
 *   steps={[
 *     { id: 'person', title: 'Person', fields: ['name'],
 *       validate: (v) => ({ name: v.name ? null : 'Enter a name' }),
 *       render: (w) => (
 *         <FormField label='Name' error={w.errorOf('name')}><TextInput {...w.bind('name')} /></FormField>
 *       ) },
 *     { id: 'check', title: 'Check', summary: true },
 *   ]}
 *   onFinish={save}
 * />
 */
function Wizard<T = any>(props: WizardProps<T>) {
  if (props.wizard)
    return <WizardView {...props} wizard={props.wizard} canCancel={!!props.onCancel} />
  return <OwnWizard {...props} />
}

function OwnWizard<T>(props: WizardProps<T>) {
  const wizard = useWizard<T>({ ...props, steps: props.steps ?? [] })
  return (
    <WizardView
      {...props}
      warnOnUnload={(props.warnOnUnload ?? true) && !props.storageKey && !props.onProgressChange}
      wizard={wizard}
      canCancel={!!props.onCancel}
    />
  )
}

function WizardView<T>(
  props: WizardViewProps<T> & { wizard: WizardController<T>; canCancel: boolean },
) {
  const { wizard, canCancel, orientation = 'horizontal', headingLevel = 3, className } = props
  const { warnOnUnload = true, finishedContent } = props
  const { current, focusRequest } = wizard
  const labels: WizardLabels = { ...defaultLabels, ...props.labels }
  const heading = useRef<HTMLHeadingElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const Heading = ('h' + headingLevel) as 'h3'

  useEffect(() => {
    if (!warnOnUnload || !wizard.dirty || wizard.finished) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [warnOnUnload, wizard.dirty, wizard.finished])

  // a new step: its title gets the focus (and is read out); after an error the first wrong field
  useEffect(() => {
    if (!focusRequest) return
    const invalid =
      focusRequest.target == 'error'
        ? content.current?.querySelector<HTMLElement>(invalidSelector)
        : null
    ;(invalid ?? heading.current)?.focus()
  }, [focusRequest?.id])

  if (!current) return null

  if (wizard.finished)
    return (
      <div className={className}>
        {typeof finishedContent == 'function'
          ? finishedContent(wizard)
          : (finishedContent ?? <Alert level='success' title='Finished' />)}
      </div>
    )

  const next = () => {
    // a control that reports a wrong value itself (IBAN, amount) also stops here
    const wrong = content.current?.querySelector<HTMLElement>(invalidSelector)
    if (wrong && Object.keys(wizard.stepErrors).length == 0) {
      wrong.focus()
      return
    }
    wizard.next()
  }

  const buttons = (
    <div className='flex flex-wrap items-center gap-2 border-t border-border pt-4'>
      {canCancel && (
        <Button variant='subtle' onClick={wizard.cancel} disabled={wizard.busy}>
          {labels.cancel}
        </Button>
      )}
      <div className='ml-auto flex flex-wrap items-center gap-2'>
        {current.optional && (
          <Button variant='subtle' onClick={wizard.skip} disabled={wizard.busy}>
            {labels.skip}
          </Button>
        )}
        {!wizard.isFirst && (
          <Button onClick={wizard.back} disabled={wizard.busy}>
            {labels.back}
          </Button>
        )}
        <Button variant='primary' onClick={next} loading={wizard.busy}>
          {current.nextLabel ?? (wizard.isLast ? labels.finish : labels.next)}
        </Button>
      </div>
    </div>
  )

  return (
    <div
      role='group'
      aria-label={props['aria-label']}
      className={cx(
        'flex w-full min-w-0 gap-5',
        orientation == 'vertical' ? 'flex-row' : 'flex-col',
        className,
      )}
    >
      <Stepper
        aria-label='Steps'
        orientation={orientation}
        className={orientation == 'vertical' ? 'w-48 shrink-0' : undefined}
        current={current.id}
        onSelect={(id) => wizard.goTo(id)}
        steps={wizard.steps.map(({ step, state, reachable }) => ({
          id: step.id,
          label: step.title,
          description: step.optional ? 'Optional' : undefined,
          icon: step.icon,
          state,
          disabled: !reachable || wizard.busy,
        }))}
      />
      <div className='flex min-w-0 flex-1 flex-col gap-4'>
        {wizard.resumed && (
          <Alert
            level='info'
            title='You are continuing an earlier entry.'
            onDismiss={wizard.dismissResumed}
            action={
              <Button size='small' onClick={wizard.reset}>
                Start over
              </Button>
            }
          />
        )}
        {wizard.finishError && (
          <Alert level='danger' title='Not finished'>
            {wizard.finishError}
          </Alert>
        )}
        <div>
          <Heading ref={heading} tabIndex={-1} className='text-base font-semibold outline-none'>
            {current.title}
          </Heading>
          {current.description && <p className='text-sm text-fg-muted'>{current.description}</p>}
        </div>
        {wizard.stepMessage && <Alert level='danger'>{wizard.stepMessage}</Alert>}
        <div
          ref={content}
          key={current.id}
          aria-busy={wizard.busy || undefined}
          onKeyDown={(e) => {
            // Enter in a text input: next step (never finishes by accident)
            const target = e.target as HTMLElement
            if (
              e.key == 'Enter' &&
              !e.defaultPrevented &&
              !e.nativeEvent.isComposing &&
              !wizard.isLast &&
              target instanceof HTMLInputElement &&
              content.current?.contains(target) &&
              !['checkbox', 'radio', 'button', 'submit', 'file'].includes(target.type) &&
              target.getAttribute('role') != 'combobox' &&
              !target.getAttribute('aria-haspopup')
            ) {
              e.preventDefault()
              next()
            }
          }}
        >
          {current.render?.(wizard) ?? (current.summary ? <WizardSummary wizard={wizard} /> : null)}
        </div>
        {buttons}
      </div>
    </div>
  )
}

export default Wizard
