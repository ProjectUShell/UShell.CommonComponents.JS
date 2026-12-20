import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/FeedbackExamples'

const raw: string = require('!!raw-loader!../examples/FeedbackExamples.tsx').default

export const DialogPage = () => (
  <DocPage
    title='Dialog'
    status='new'
    lead='Modal window for a decision, a short form or details. Everything behind it waits: use it only when the user has to finish or cancel before continuing.'
    imports={['Dialog', 'confirmDialog']}
  >
    <Section title='Examples'>
      <Example
        title='Form in a dialog'
        description='Title, description, body and an action row. data-autofocus chooses the first focused field.'
        code={region(raw, 'DialogBasic')}
      >
        <ex.DialogBasic />
      </Example>
      <Example title='Sizes' code={region(raw, 'DialogSizes')}>
        <ex.DialogSizes />
      </Example>
      <Example
        title='Confirmation'
        description='confirmDialog() returns a Promise<boolean> - no state needed in the calling component. With danger the focus starts on Cancel.'
        code={region(raw, 'ConfirmExample')}
      >
        <ex.ConfirmExample />
      </Example>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Title as a question or task ("Delete employee?", "Edit employee").',
          'Buttons named by the action ("Delete", "Save"); the primary action last, at most one primary.',
          <>
            Set <InlineCode>closeOnBackdrop=false</InlineCode> for forms that would lose input.
          </>,
        ]}
        donts={[
          'Dialogs on top of dialogs - use a Drawer or a second step.',
          'Dialogs for messages that need no answer - use a Toast or an Alert.',
          '"Yes" / "No" buttons.',
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'open', type: 'boolean', default: 'true', description: 'Shows the dialog.' },
          {
            name: 'onClose',
            type: '() => void',
            description: 'Close request: close button, Escape, click on the backdrop.',
          },
          { name: 'title', type: 'ReactNode', description: 'Heading; accessible name.' },
          { name: 'description', type: 'ReactNode', description: 'Text below the title.' },
          { name: 'footer', type: 'ReactNode', description: 'Action row, usually Buttons.' },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large' | 'xlarge' | 'full' | 'auto'",
            default: "'medium'",
            description: 'Width preset; auto fits the content.',
          },
          { name: 'width / height', type: 'string', description: 'Explicit CSS size.' },
          {
            name: 'dismissible',
            type: 'boolean',
            default: 'true if onClose',
            description: 'false: no close button, Escape and backdrop do nothing.',
          },
          { name: 'closeOnBackdrop', type: 'boolean', default: 'true', description: '' },
          { name: 'hideCloseButton', type: 'boolean', default: 'false', description: '' },
          {
            name: 'role',
            type: "'dialog' | 'alertdialog'",
            default: "'dialog'",
            description: 'alertdialog for confirmations.',
          },
          {
            name: 'initialFocusRef',
            type: 'RefObject',
            description: 'First focused element (else [data-autofocus], else the dialog).',
          },
          {
            name: 'className / bodyClassName',
            type: 'string',
            description: 'Classes of the panel / the scrollable body.',
          },
        ]}
      />
      <PropsTable
        title='confirmDialog(options): Promise<boolean>'
        rows={[
          { name: 'title', type: 'ReactNode', description: 'The question.' },
          { name: 'message', type: 'ReactNode', description: 'Consequences, the affected object.' },
          { name: 'confirmLabel', type: 'string', default: "'OK'", description: 'A verb.' },
          { name: 'cancelLabel', type: 'string', default: "'Cancel'", description: '' },
          {
            name: 'danger',
            type: 'boolean',
            default: 'false',
            description: 'Red confirm button, focus on Cancel.',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab / Shift+Tab', 'Moves through the dialog; the focus does not leave it.'],
          ['Esc', 'Closes (if dismissible); an open list inside closes first.'],
        ]}
      />
      <Callout title='Focus'>
        The focus moves into the dialog when it opens and returns to the element that opened it.
        Lists, menus and popovers opened from inside the dialog keep working.
      </Callout>
    </Section>
    <Section title='Replaces'>
      <Callout title='Modal, Modal3, ModalOld, Modal2Old, showDialog, showDialog2'>
        These are deprecated shells over Dialog with their former props.{' '}
        <InlineCode>Dialog</InlineCode> still accepts the old <InlineCode>buttons</InlineCode> /{' '}
        <InlineCode>onResult</InlineCode> props; Escape now answers Cancel when there is a Cancel
        button.
      </Callout>
    </Section>
  </DocPage>
)

export const DrawerPage = () => (
  <DocPage
    title='Drawer'
    status='new'
    lead='Side panel over the page: details, filters or a form next to a list, without losing the context.'
    imports={['Drawer']}
  >
    <Section title='Examples'>
      <Example title='Details' code={region(raw, 'DrawerExample')}>
        <ex.DrawerExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'open', type: 'boolean', description: 'Shows the drawer.' },
          { name: 'onClose', type: '() => void', description: 'Close button, Escape, backdrop.' },
          { name: 'title / description', type: 'ReactNode', description: '' },
          { name: 'footer', type: 'ReactNode', description: 'Action row at the bottom.' },
          {
            name: 'placement',
            type: "'left' | 'right'",
            default: "'right'",
            description: '',
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '20 / 30 / 45 rem, at most the viewport.',
          },
          { name: 'closeOnBackdrop', type: 'boolean', default: 'true', description: '' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable rows={[['Esc', 'Closes the drawer.']]} />
    </Section>
  </DocPage>
)

export const ToastPage = () => (
  <DocPage
    title='Toast'
    status='new'
    lead='Short, non-blocking message at the top right: "Saved", "Export started". Disappears by itself; hovering pauses it.'
    imports={['showToast', 'dismissToast']}
  >
    <Section title='Examples'>
      <Example title='Levels, title and action' code={region(raw, 'ToastExample')}>
        <ex.ToastExample />
      </Example>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Confirm the result of an action the user just triggered.',
          'Offer Undo instead of asking before reversible actions.',
        ]}
        donts={[
          'Errors that need a decision - use a Dialog.',
          'Problems of a form or page - use an Alert next to the cause.',
          'Long texts; more than one action.',
        ]}
      />
    </Section>
    <Section title='API'>
      <PropsTable
        title='showToast(options | message): id'
        rows={[
          { name: 'message', type: 'ReactNode', description: 'Main text.' },
          { name: 'title', type: 'ReactNode', description: 'Bold first line.' },
          {
            name: 'level',
            type: "'info' | 'success' | 'warning' | 'danger'",
            default: "'info'",
            description: '',
          },
          {
            name: 'duration',
            type: 'number (ms)',
            default: '4000, danger 8000',
            description: '0 = stays until closed.',
          },
          { name: 'action', type: '{ label, onClick }', description: 'One action, e.g. Undo.' },
          { name: 'content', type: 'ReactNode', description: 'Own content instead of the layout.' },
        ]}
      />
      <Callout title='Replaces showNotification'>
        <InlineCode>showNotification(text, 'Success' | 'Warn' | 'Error' | 'Info')</InlineCode> and{' '}
        <InlineCode>showNotification1(element)</InlineCode> still work and use the same stack.
      </Callout>
    </Section>
  </DocPage>
)

export const AlertPage = () => (
  <DocPage
    title='Alert'
    status='new'
    lead='Message inside a page or form that stays until the cause is gone: validation summary, locked record, missing permission.'
    imports={['Alert']}
  >
    <Section title='Examples'>
      <Example title='Levels, title, action, dismiss' code={region(raw, 'AlertExample')}>
        <ex.AlertExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'level',
            type: "'info' | 'success' | 'warning' | 'danger'",
            default: "'info'",
            description: 'warning and danger are announced immediately (role alert).',
          },
          { name: 'title', type: 'ReactNode', description: '' },
          { name: 'children', type: 'ReactNode', description: 'The message.' },
          { name: 'action', type: 'ReactNode', description: 'E.g. a small Button.' },
          { name: 'onDismiss', type: '() => void', description: 'Shows a close button.' },
          { name: 'showIcon', type: 'boolean', default: 'true', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

export const ProgressBarPage = () => (
  <DocPage
    title='ProgressBar'
    status='new'
    lead='Progress of a longer operation. Without a value it shows that something is running.'
    imports={['ProgressBar']}
  >
    <Section title='Examples'>
      <Example title='Determinate, indeterminate, levels' code={region(raw, 'ProgressExample')}>
        <ex.ProgressExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'value', type: 'number', description: 'undefined = indeterminate.' },
          { name: 'max', type: 'number', default: '100', description: '' },
          { name: 'label', type: 'ReactNode', description: 'Text above; accessible name.' },
          { name: 'description', type: 'ReactNode', description: 'Text below.' },
          { name: 'showValue', type: 'boolean', default: 'false', description: 'Percentage.' },
          {
            name: 'level',
            type: "'primary' | 'success' | 'warning' | 'danger'",
            default: "'primary'",
            description: '',
          },
          { name: 'size', type: "'small' | 'medium'", default: "'medium'", description: '' },
        ]}
      />
    </Section>
  </DocPage>
)
