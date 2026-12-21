import React from 'react'
import {
  Callout,
  CodeBlock,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/WizardExamples'

const raw: string = require('!!raw-loader!../examples/WizardExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  /** another region of the file is shown before the code of the example */
  also?: string
}> = ({ name, title, description, also }) => {
  const Component = ex[name] as React.FC
  const code: string = [also ? region(raw, also) : '', region(raw, name)]
    .filter(Boolean)
    .join('\n\n')
  return (
    <Example title={title} description={description} layout='free' code={code}>
      <Component />
    </Example>
  )
}

const stepRows = [
  { name: 'id, title', type: 'string', description: 'Required.' },
  { name: 'description', type: 'ReactNode', description: 'Below the title of the step.' },
  { name: 'icon', type: 'string', description: 'Icon in the stepper instead of the number.' },
  {
    name: 'fields',
    type: 'string[]',
    description:
      'Names of the values of this step: server errors lead here, "Skip" resets them, the summary lists them. DataSourceWizard also shows and checks them.',
  },
  {
    name: 'render',
    type: '(wizard) => ReactNode',
    description: 'The content. The wizard has values, bind, setValue, errorOf, goTo, ...',
  },
  {
    name: 'validate',
    type: '(values) => { [name]: text } | text | null',
    description:
      'Checks the step. Runs often, so without requests. A text is shown above the step.',
  },
  {
    name: 'check',
    type: '(values) => Promise<...>',
    description: 'Check with a request; runs with "Next" and again only after a change.',
  },
  { name: 'when', type: '(values) => boolean', description: 'false: the step does not exist.' },
  { name: 'optional', type: 'boolean', description: 'Shows "Skip".' },
  { name: 'summary', type: 'boolean', description: 'Lists the values of all other steps.' },
  {
    name: 'summaryItems',
    type: '(values) => { label, value }[]',
    description: 'Own texts for the summary. Default: the fields.',
  },
  { name: 'nextLabel', type: 'string', description: 'Label of the main button in this step.' },
]

const viewRows = [
  {
    name: 'orientation',
    type: "'horizontal' | 'vertical'",
    default: "'horizontal'",
    description: 'Stepper above or left.',
  },
  { name: 'labels', type: '{ next, back, skip, finish, cancel }', description: 'Button texts.' },
  {
    name: 'finishedContent',
    type: 'ReactNode | (wizard) => ReactNode',
    description: 'Shown at the end.',
  },
  {
    name: 'warnOnUnload',
    type: 'boolean',
    default: 'true',
    description: 'Asks before the browser tab is closed with entries that are not stored.',
  },
  { name: 'headingLevel', type: '2 | 3 | 4', default: '3', description: 'Of the step title.' },
]

const flowRows = [
  {
    name: 'navigation',
    type: "'visited' | 'free'",
    default: "'visited'",
    description: 'Where the stepper leads: to steps already seen, or everywhere.',
  },
  {
    name: 'onCancel',
    type: '() => void',
    description: 'Shows "Cancel"; asks first when something was entered.',
  },
  {
    name: 'initialProgress',
    type: 'WizardProgress | null',
    description: 'Continues here: { values, stepId, visited, skipped }.',
  },
  {
    name: 'onProgressChange',
    type: '(progress | null) => void',
    description: 'After every change; null when finished or started over.',
  },
  {
    name: 'storageKey',
    type: 'string',
    description: 'Keeps the progress in this browser until finished or cancelled.',
  },
]

const Privacy = () => (
  <Callout title='Personal data'>
    <span>
      <InlineCode>storageKey</InlineCode> stores the values unencrypted in the local storage of the
      browser. The shell does the same with the unit of work. For personal or bank data on shared
      computers, store the progress on your server with <InlineCode>onProgressChange</InlineCode>.
    </span>
  </Callout>
)

export const WizardPage = () => (
  <DocPage
    title='Wizard'
    status='new'
    lead='Leads through a longer entry step by step and checks every step before the next one opens.'
    imports={['Wizard', 'useWizard', 'WizardSummary']}
  >
    <Section title='Examples'>
      <E
        name='WizardBasic'
        title='Conditional step, optional step, summary'
        description='With the nationality "Other" one more step appears. The bank account can be skipped.'
        also='Steps'
      />
      <E name='WizardCheck' title='Check on the server' description='Next waits for the answer.' />
      <E
        name='WizardServerError'
        title='Error when finishing'
        description='The error leads to the step of the field.'
      />
      <E name='WizardVertical' title='Stepper on the left, own button texts' />
      <E
        name='WizardFree'
        title='Free navigation, icons'
        description='For existing data: every step can be opened directly. Everything is checked at the end.'
      />
      <E name='WizardOwnSummary' title='Own content in the summary, own label for one step' />
      <E name='WizardDialog' title='In a dialog' />
      <E
        name='WizardHook'
        title='Own user interface'
        description='The logic without the look: useWizard.'
      />
    </Section>
    <Section title='Continue later'>
      <E
        name='WizardProgressExample'
        title='Progress outside'
        description='Enter something, leave the page and come back.'
      />
      <E
        name='WizardStorage'
        title='In the browser'
        description='Enter something and reload the page.'
      />
      <Prose>
        <p>In a widget of the shell the unit of work keeps the progress:</p>
      </Prose>
      <CodeBlock
        code={`const { state, widgetHost } = inputData

<Wizard
  steps={steps}
  initialProgress={state.unitOfWork.wizard}
  onProgressChange={(wizard) => {
    state.unitOfWork = { ...state.unitOfWork, wizard }
    widgetHost.populateChangedState(state)
  }}
/>`}
      />
      <Privacy />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use it for entries that are done rarely and have an order: hiring, moving, a claim.',
          'Keep 3 to 6 steps with a noun as title.',
          'End with a summary when the result cannot be changed easily.',
        ]}
        donts={[
          'For daily work with known fields: a form is faster.',
          'For views of the same object: use Tabs.',
          'Do not save parts after single steps; save once at the end.',
        ]}
      />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          ['Enter', 'In a text input: Next. In the last step it does not finish.'],
          ['Tab', 'Stepper, content, buttons.'],
        ]}
      />
      <Prose>
        <p>
          After a change of the step its title has the focus; after an error the first wrong field.
        </p>
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'steps', type: 'WizardStep[]', description: 'See below.' },
          { name: 'initialValues', type: 'object', description: 'Values at the start.' },
          {
            name: 'values / onChange',
            type: 'object / (changes, values) => void',
            description: 'Keeps the values outside.',
          },
          {
            name: 'onFinish',
            type: '(values) => void | Promise',
            description:
              'All steps are valid. A thrown error is shown; errors by field lead to the step. Return false to stay.',
          },
          ...flowRows,
          ...viewRows,
          { name: 'wizard', type: 'WizardController', description: 'State of an own useWizard.' },
        ]}
      />
    </Section>
    <Section title='A step'>
      <PropsTable rows={stepRows} />
      <Prose>
        <p>
          Values of a step that no longer applies (<InlineCode>when</InlineCode>) stay in{' '}
          <InlineCode>values</InlineCode>; ignore them in <InlineCode>onFinish</InlineCode>.
          DataSourceWizard does this by itself.
        </p>
      </Prose>
    </Section>
  </DocPage>
)

export const DataSourceWizardPage = () => (
  <DocPage
    title='DataSourceWizard'
    status='new'
    lead='Creates or edits one record of a FUSE-fx repository or any other data source step by step.'
    imports={['DataSourceWizard']}
  >
    <Section title='Examples'>
      <E
        name='RecordNew'
        title='New record'
        description='Every step only names its fields. Choose Brazil to see the conditional step.'
        also='RecordSteps'
      />
      <E name='RecordEdit' title='Existing record' />
      <E name='RecordMixed' title='Own rules and own content' />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>The record is saved once at the end, as one insert or update.</li>
          <li>
            Fields of steps that do not apply or were skipped are not checked and keep the value
            they had before.
          </li>
          <li>
            A required field that no step shows is named when finishing. Give it a value with{' '}
            <InlineCode>defaultValues</InlineCode> or leave it out with{' '}
            <InlineCode>exclude</InlineCode>.
          </li>
          <li>
            Several entities in one transaction: use Wizard and call a service of your server in{' '}
            <InlineCode>onFinish</InlineCode>.
          </li>
        </ul>
      </Prose>
      <Privacy />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'dataSource', type: 'IDataSource', description: 'The repository of the entity.' },
          { name: 'steps', type: 'WizardStep[]', description: 'See Wizard; mostly only fields.' },
          {
            name: 'dataSourceManager, schemaRoot, layout',
            type: '',
            description: 'Lookups, labels, value formats, as in DataSourceForm.',
          },
          {
            name: 'recordKey / record, isNew',
            type: 'unknown / object',
            description: 'An existing record; without them a new one.',
          },
          { name: 'defaultValues', type: 'object', description: 'Values of a new record.' },
          {
            name: 'fields, include, exclude, validate',
            type: '',
            description: 'Adapt fields and rules, as in DataSourceForm.',
          },
          {
            name: 'onSaved',
            type: '(record, wasNew) => void',
            description: 'After saving, with the values of the server.',
          },
          {
            name: 'columns, labelPosition, renderControl, onCreateLookupRecord',
            type: '',
            description: 'As in DataSourceForm.',
          },
          ...flowRows,
          ...viewRows,
        ]}
      />
    </Section>
  </DocPage>
)

export const StepperPage = () => (
  <DocPage
    title='Stepper'
    status='new'
    lead='Shows the steps of a process and how far it is. Part of the wizard, also usable alone.'
    imports={['Stepper']}
  >
    <Section title='Examples'>
      <E name='StepperStates' title='States and descriptions' />
      <E name='StepperFinished' title='Everything done' description='Without a current step.' />
      <E name='StepperIcons' title='Icons instead of numbers' />
      <E name='StepperVertical' title='Vertical' />
      <E
        name='StepperCompact'
        title='Compact'
        description='Always, or by itself when there is not enough width: drag the corner of the lower box.'
      />
      <E name='StepperSelect' title='Selectable steps' description='The last one is disabled.' />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'steps',
            type: 'StepperStep[]',
            description: 'id, label, description, icon, state, disabled.',
          },
          {
            name: 'steps[].state',
            type: "'open' | 'done' | 'error' | 'skipped'",
            default: "'open'",
            description: 'Also read out by screen readers.',
          },
          { name: 'current', type: 'string | null', description: 'id of the current step.' },
          { name: 'onSelect', type: '(id) => void', description: 'Makes the steps clickable.' },
          {
            name: 'orientation',
            type: "'horizontal' | 'vertical'",
            default: "'horizontal'",
            description: '',
          },
          {
            name: 'compact',
            type: "boolean | 'auto'",
            default: "'auto'",
            description: '"Step 2 of 4" and a bar.',
          },
          { name: 'aria-label', type: 'string', default: "'Progress'", description: '' },
        ]}
      />
    </Section>
  </DocPage>
)
