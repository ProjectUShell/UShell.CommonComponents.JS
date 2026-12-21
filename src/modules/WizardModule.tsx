import React, { useContext, useMemo, useRef, useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { entityLayoutOf, propertyKeyOf } from '../binding/schemaFields'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import DataSourceWizard from '../wizard/DataSourceWizard'
import { WizardProgress, WizardStep } from '../wizard/useWizard'
import {
  defaultValuesParameter,
  entityNameParameter,
  layoutParameter,
  recordEventArgs,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import { ModuleDirtyContext } from './ModuleDirtyContext'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems } from './ModuleFrame'
import { RecordModule, useRecordModule } from './moduleRecords'
import {
  announceRecordsChanged,
  canCloseUsecase,
  closeUsecase,
  fireModuleEvent,
  recordArgs,
  useViewState,
} from './moduleRuntime'

export interface WizardStepDescription {
  title: string
  description?: string
  icon?: string
  fields?: string[]
  when?: { [field: string]: unknown }
  optional?: boolean
  summary?: boolean
}

interface WizardModuleParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  recordKey?: unknown
  defaultValues?: { [field: string]: unknown }
  steps?: WizardStepDescription[]
  orientation: 'horizontal' | 'vertical'
  columns: 1 | 2 | 3 | 'auto'
  labelPosition: 'top' | 'left'
  navigation: 'visited' | 'free'
  finishLabel?: string
  finishedText?: string
  closeAfterSave: boolean
}

interface WizardViewState {
  entry: { recordKey: unknown; progress: WizardProgress } | null
}

/** { CountryId: 3 } or { CountryId: [3, 4] }: all fields have (one of) these values */
export function matchesValues(record: any, when: { [field: string]: unknown }): boolean {
  return Object.keys(when).every((name) => {
    const value: unknown = record?.[propertyKeyOf(record ?? {}, name)] ?? null
    const wanted: unknown[] = ([] as unknown[]).concat(when[name])
    return wanted.some((w) => (w ?? null) === value || (w != null && String(w) === String(value)))
  })
}

/** the steps of the description, otherwise one per section of the layout and a summary */
export function wizardSteps(
  given: WizardStepDescription[] | undefined,
  layout: LayoutDescriptionRoot | undefined,
  entityName: string,
): WizardStep[] {
  const descriptions: WizardStepDescription[] =
    given ??
    (entityLayoutOf(layout, entityName)?.partitions ?? [])
      .filter((s) => s.fields?.length > 0)
      .map((s, i) => ({ title: s.name || `Step ${i + 1}`, fields: s.fields }))
  if (!given && descriptions.length > 0) descriptions.push({ title: 'Check', summary: true })
  return descriptions.map(({ when, ...step }, index) => ({
    ...step,
    id: String(index),
    when: when && ((record: any) => matchesValues(record, when)),
  }))
}

const WizardModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<WizardModuleParameters>(widget, wizardModule.parameters)
  const { steps: given, layoutDescription, entityName, recordKey } = m.parameters
  const steps = useMemo(
    () => (Array.isArray(given) || !given ? wizardSteps(given, layoutDescription, entityName) : []),
    [given, layoutDescription, entityName],
  )
  if (m.problems) return <>{m.problems}</>
  if (steps.length == 0)
    return (
      <ModuleProblems
        problems={[
          {
            parameter: 'steps',
            message: "'steps' is missing, and the layout has no sections (partitions) for steps.",
          },
        ]}
        usecaseKey={widget.state.usecaseKey}
      />
    )
  return (
    <ModuleArea title={m.parameters.title}>
      <RecordWizard
        key={JSON.stringify([m.dataSource.dataSourceUid, entityName, recordKey ?? null])}
        {...m}
        steps={steps}
      />
    </ModuleArea>
  )
}

const RecordWizard: React.FC<RecordModule<WizardModuleParameters> & { steps: WizardStep[] }> = ({
  parameters: p,
  dataSource,
  manager,
  widget,
  steps,
}) => {
  const schema = dataSource.entitySchema!
  const { initial, save } = useViewState<WizardViewState>(widget)
  const reportDirty = useContext(ModuleDirtyContext)
  const [start] = useState<WizardProgress | null>(() => {
    const entry = initial.entry
    return entry &&
      JSON.stringify(entry.recordKey ?? null) == JSON.stringify(p.recordKey ?? null) &&
      // the description may have changed since
      steps.some((s) => s.id == entry.progress.stepId)
      ? entry.progress
      : null
  })
  const [savedLabel, setSavedLabel] = useState('')
  const isNew: boolean = p.recordKey === undefined || p.recordKey === null
  // after the end a late "nothing entered" must not bring back the state of a closed use case
  const done = useRef(false)
  const cancel = canCloseUsecase(widget.current)
    ? () => {
        done.current = true
        save({ entry: null })
        fireModuleEvent(widget.current, 'cancelled', { entityName: schema.name, key: p.recordKey })
        closeUsecase(widget.current)
      }
    : undefined

  return (
    <DataSourceWizard
      aria-label={p.title}
      dataSource={dataSource}
      dataSourceManager={manager}
      layout={p.layoutDescription}
      recordKey={isNew ? undefined : p.recordKey}
      defaultValues={p.defaultValues}
      // there is no parent record around the assistant that would set its key
      showParentKeys
      steps={steps}
      orientation={p.orientation}
      columns={p.columns}
      labelPosition={p.labelPosition}
      navigation={p.navigation}
      labels={{ finish: p.finishLabel ?? (isNew ? 'Create' : 'Save') }}
      initialProgress={start}
      onProgressChange={(progress) => {
        reportDirty?.(!!progress)
        if (!progress && done.current) return
        done.current = false
        save({ entry: progress && { recordKey: p.recordKey ?? null, progress } })
      }}
      onCancel={cancel}
      onSaved={(record, wasNew) => {
        const args = recordArgs(dataSource, record, p.layoutDescription)
        done.current = true
        save({ entry: null })
        setSavedLabel(args.label)
        announceRecordsChanged(schema.name)
        fireModuleEvent(widget.current, 'saved', { ...args, wasNew })
        if (p.closeAfterSave) closeUsecase(widget.current)
      }}
      finishedContent={(wizard) => (
        <div className='flex flex-col items-start gap-3'>
          <Alert level='success' title={savedLabel ? `${savedLabel} was saved` : 'Saved'}>
            {p.finishedText}
          </Alert>
          {isNew && (
            <Button
              onClick={() => {
                done.current = false
                wizard.reset()
              }}
            >
              Enter another one
            </Button>
          )}
        </div>
      )}
    />
  )
}

export const wizardModule: StandardModule = {
  widgetClass: 'wizard',
  aliases: ['assistant'],
  title: 'Assistant',
  description:
    'Creates or edits a record step by step, with checks per step and a summary. Steps can depend on values entered before. An entry can be continued later.',
  category: 'Assistants',
  icon: 'list-checks',
  component: WizardModule,
  parameters: [
    { ...entityNameParameter, description: 'Name of the entity of the record.' },
    {
      name: 'recordKey',
      title: 'Key of the record',
      type: 'recordKey',
      group: 'Data',
      perInstance: true,
      description: 'The record to edit. Without a key the assistant creates a new record.',
    },
    { ...defaultValuesParameter, perInstance: true },
    storeNameParameter,
    {
      name: 'steps',
      title: 'Steps',
      type: 'items',
      group: 'Data',
      description:
        'Default: one step per section (partition) of the layout and a summary. Labels, checks and inputs come from the schema and the layout as in the form.',
      items: [
        {
          name: 'title',
          title: 'Title',
          type: 'text',
          required: true,
          description: 'Name of the step.',
        },
        {
          name: 'fields',
          title: 'Fields',
          type: 'fields',
          description: 'The fields of this step.',
        },
        {
          name: 'when',
          title: 'Only when',
          type: 'values',
          description:
            'The step only exists with these values, for example { "CountryId": 3 } or { "CountryId": [3, 4] }.',
        },
        {
          name: 'optional',
          title: 'Can be skipped',
          type: 'boolean',
          default: false,
          description: 'Shows "Skip".',
        },
        {
          name: 'summary',
          title: 'Summary',
          type: 'boolean',
          default: false,
          description: 'The step lists all values of the other steps, usually the last one.',
        },
        {
          name: 'description',
          title: 'Description',
          type: 'text',
          description: 'Text below the title.',
        },
        {
          name: 'icon',
          title: 'Icon',
          type: 'text',
          description: 'Name of an icon instead of the number.',
        },
      ],
    },
    titleParameter,
    layoutParameter,
    {
      name: 'orientation',
      title: 'Position of the steps',
      type: 'choice',
      default: 'horizontal',
      choices: [
        { value: 'horizontal', label: 'Above the content' },
        { value: 'vertical', label: 'Left of the content' },
      ],
      group: 'Display',
      description: 'Where the list of the steps is.',
    },
    {
      name: 'columns',
      title: 'Columns of the fields',
      type: 'choice',
      default: 'auto',
      choices: [
        { value: 'auto', label: 'As many as fit' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
        { value: 3, label: '3' },
      ],
      group: 'Display',
      description: 'Number of fields next to each other.',
    },
    {
      name: 'labelPosition',
      title: 'Labels',
      type: 'choice',
      default: 'top',
      choices: [
        { value: 'top', label: 'Above the field' },
        { value: 'left', label: 'Left of the field' },
      ],
      group: 'Display',
      description: 'Where the labels are.',
    },
    {
      name: 'finishLabel',
      title: 'Text of the last button',
      type: 'text',
      group: 'Display',
      description: 'Default: "Create" for a new record, otherwise "Save".',
    },
    {
      name: 'finishedText',
      title: 'Text at the end',
      type: 'text',
      group: 'Display',
      description: 'Shown after saving, for example what happens next.',
    },
    {
      name: 'navigation',
      title: 'Free order',
      type: 'choice',
      default: 'visited',
      choices: [
        { value: 'visited', label: 'Back to steps already seen' },
        { value: 'free', label: 'To every step' },
      ],
      group: 'Behavior',
      description: 'Which steps the user can choose directly.',
    },
    {
      name: 'closeAfterSave',
      title: 'Close after saving',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description:
        'Closes the tab or the dialog after saving. Off, and in fixed tabs: a message and "Enter another one".',
    },
  ],
  events: [
    {
      name: 'saved',
      title: 'Saved',
      description: 'The record was saved, for example to open it in a tab.',
      args: [...recordEventArgs, { name: 'wasNew', description: 'true for a new record.' }],
    },
    {
      name: 'cancelled',
      title: 'Cancelled',
      description: 'The assistant was closed with "Cancel".',
      args: recordEventArgs.slice(0, 2),
    },
  ],
  outputs: [],
}

export default WizardModule
