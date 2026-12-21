import React from 'react'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'
import { beautifyPascalCase, getValue } from '../utils/StringUtils'
import type { WizardController, WizardStep, WizardSummaryItem } from './useWizard'

export interface WizardSummaryProps {
  wizard: WizardController<any>
  /** shows "Change" beside every step (default true) */
  editable?: boolean
  headingLevel?: 3 | 4 | 5
  className?: string
}

function plainText(value: unknown): React.ReactNode {
  if (value === null || value === undefined || value === '' || Number.isNaN(value)) return ''
  if (typeof value == 'boolean') return value ? 'Yes' : 'No'
  if (value instanceof Date) return value.toLocaleDateString()
  if (Array.isArray(value)) return value.map(plainText).join(', ')
  if (typeof value == 'object') return JSON.stringify(value)
  return String(value)
}

const itemsOf = (step: WizardStep, values: any): WizardSummaryItem[] =>
  step.summaryItems?.(values) ??
  (step.fields ?? []).map((name) => ({
    label: beautifyPascalCase(name),
    value: plainText(getValue(values, name)),
  }))

/**
 * All values of a wizard, grouped by step, with a way back to each of them. `Wizard` shows it for a
 * step with `summary: true`; use it directly to add own content.
 *
 * @example
 * { id: 'check', title: 'Check', render: (wizard) => <WizardSummary wizard={wizard} /> }
 */
const WizardSummary: React.FC<WizardSummaryProps> = ({
  wizard,
  editable = true,
  headingLevel = 4,
  className,
}) => {
  const Heading = ('h' + headingLevel) as 'h4'
  return (
    <div className={cx('@container flex flex-col divide-y divide-border', className)}>
      {wizard.steps
        .filter(({ step }) => !step.summary && step.id != wizard.current.id)
        .map(({ step, state }) => {
          const items = state == 'skipped' ? [] : itemsOf(step, wizard.values)
          return (
            <section key={step.id} aria-label={step.title} className='py-3 first:pt-0 last:pb-0'>
              <div className='flex items-center justify-between gap-2'>
                <Heading className='text-sm font-semibold'>{step.title}</Heading>
                {editable && !wizard.finished && (
                  <Button
                    size='small'
                    variant='subtle'
                    aria-label={`Change ${step.title}`}
                    disabled={wizard.busy}
                    onClick={() => wizard.goTo(step.id)}
                  >
                    Change
                  </Button>
                )}
              </div>
              {state == 'skipped' && <p className='text-sm text-fg-muted'>Skipped</p>}
              {items.length > 0 && (
                <dl className='mt-1 grid grid-cols-1 gap-x-6 gap-y-1 text-sm @lg:grid-cols-2'>
                  {items.map((item, i) => (
                    <div key={i} className='flex min-w-0 gap-2'>
                      <dt className='w-36 shrink-0 text-fg-muted'>{item.label}</dt>
                      <dd className='m-0 min-w-0 [overflow-wrap:anywhere]'>
                        {item.value === '' || item.value === null || item.value === undefined
                          ? '–'
                          : item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )
        })}
    </div>
  )
}

export default WizardSummary
