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
      <Example
        title='Minimal'
        description='Only a title and content, no footer: closes with ×, Escape or the backdrop.'
        code={region(raw, 'DialogMinimal')}
      >
        <ex.DialogMinimal />
      </Example>
      <Example
        title='Sizes'
        description='small, medium (default), large, xlarge, full and auto.'
        code={region(raw, 'DialogSizes')}
      >
        <ex.DialogSizes />
      </Example>
      <Example
        title='Explicit width and height'
        description='width / height take CSS values and override size.'
        code={region(raw, 'DialogCustomSize')}
      >
        <ex.DialogCustomSize />
      </Example>
      <Example
        title='Footer actions'
        description='The footer aligns right; className="mr-auto" moves a secondary destructive action to the left.'
        code={region(raw, 'DialogFooter')}
      >
        <ex.DialogFooter />
      </Example>
      <Example
        title='Destructive confirmation'
        description='role="alertdialog", danger button, focus on the safe action, no close on backdrop.'
        code={region(raw, 'DialogDanger')}
      >
        <ex.DialogDanger />
      </Example>
      <Example
        title='Not dismissible'
        description='dismissible={false}: no × button, Escape and backdrop do nothing - only the footer closes it.'
        code={region(raw, 'DialogNotDismissible')}
      >
        <ex.DialogNotDismissible />
      </Example>
      <Example
        title='Backdrop and close button'
        description='closeOnBackdrop={false} protects forms from accidental clicks; hideCloseButton removes the ×.'
        code={region(raw, 'DialogBackdrop')}
      >
        <ex.DialogBackdrop />
      </Example>
      <Example
        title='Long content'
        description='The body scrolls, header and footer stay; bodyClassName="" removes the padding for a table.'
        code={region(raw, 'DialogLongContent')}
      >
        <ex.DialogLongContent />
      </Example>
      <Example
        title='Lists, menus and tooltips inside'
        description='Overlays opened in the dialog render above it and keep the focus trap working.'
        code={region(raw, 'DialogOverlays')}
      >
        <ex.DialogOverlays />
      </Example>
      <Example
        title='Confirmation'
        description='confirmDialog() returns a Promise<boolean> - no state needed in the calling component. With danger the focus starts on Cancel.'
        code={region(raw, 'ConfirmExample')}
      >
        <ex.ConfirmExample />
      </Example>
      <Example
        title='Confirmation without danger'
        description='Primary confirm button, own labels - or just a title with the default OK / Cancel.'
        code={region(raw, 'ConfirmNeutral')}
      >
        <ex.ConfirmNeutral />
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
          {
            name: 'top / bottom / left / right',
            type: 'string',
            deprecated: true,
            description: 'Fixed position of the legacy Modal; use size.',
          },
          {
            name: 'buttons / onResult',
            type: "('Ok' | 'Cancel')[] / (result) => void",
            deprecated: true,
            description: 'Legacy button row; use footer.',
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
      <Example
        title='Details'
        description='Title, description, content and a footer.'
        code={region(raw, 'DrawerExample')}
      >
        <ex.DrawerExample />
      </Example>
      <Example
        title='Placement and sizes'
        description='right (default) or left; small 20rem, medium 30rem, large 45rem.'
        code={region(raw, 'DrawerPlacementSizes')}
      >
        <ex.DrawerPlacementSizes />
      </Example>
      <Example
        title='Form'
        description='closeOnBackdrop={false} keeps input safe; initialFocusRef focuses the first field.'
        code={region(raw, 'DrawerForm')}
      >
        <ex.DrawerForm />
      </Example>
      <Example
        title='Long content without footer'
        description='The body scrolls; bodyClassName="p-0" lets a list run edge to edge.'
        code={region(raw, 'DrawerLongContent')}
      >
        <ex.DrawerLongContent />
      </Example>
      <Example
        title='Not dismissible'
        description='dismissible={false}: no close button, Escape and backdrop do nothing - for input that must be saved or discarded explicitly.'
        code={region(raw, 'DrawerNotDismissible')}
      >
        <ex.DrawerNotDismissible />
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
          {
            name: 'dismissible',
            type: 'boolean',
            default: 'true',
            description: 'false: no close button, Escape and backdrop do not close.',
          },
          { name: 'closeOnBackdrop', type: 'boolean', default: 'true', description: '' },
          {
            name: 'initialFocusRef',
            type: 'RefObject',
            description: 'First focused element (else [data-autofocus], else the panel).',
          },
          {
            name: 'className / bodyClassName',
            type: 'string',
            description: 'Classes of the panel / the scrollable body (default padding).',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab / Shift+Tab', 'Moves through the drawer; the focus does not leave it.'],
          ['Esc', 'Closes the drawer.'],
        ]}
      />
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
      <Example
        title='All looks at a glance'
        description='ToastView renders the look of a toast inline: every level, with title, with action and close button.'
        code={region(raw, 'ToastGallery')}
      >
        <ex.ToastGallery />
      </Example>
      <Example
        title='Levels'
        description='info (default), success, warning, danger; a string is a shortcut for { message }.'
        code={region(raw, 'ToastLevels')}
      >
        <ex.ToastLevels />
      </Example>
      <Example
        title='Duration and persistent'
        description='duration in ms (paused while hovered); 0 keeps the toast until the user closes it.'
        code={region(raw, 'ToastDuration')}
      >
        <ex.ToastDuration />
      </Example>
      <Example
        title='Dismiss from code'
        description='A persistent "running" toast replaced by the result when the work is done.'
        code={region(raw, 'ToastProgrammatic')}
      >
        <ex.ToastProgrammatic />
      </Example>
      <Example
        title='Custom content'
        description='content replaces the standard layout completely.'
        code={region(raw, 'ToastCustom')}
      >
        <ex.ToastCustom />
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
      <PropsTable
        title='dismissToast(id)'
        rows={[{ name: 'id', type: 'string', description: 'The id returned by showToast.' }]}
      />
      <PropsTable
        title='ToastView (look of one toast, inline)'
        rows={[
          { name: 'level', type: 'StatusLevel', default: "'info'", description: '' },
          { name: 'title / message', type: 'ReactNode', description: 'As showToast.' },
          { name: 'action', type: '{ label, onClick }', description: 'Calls onClose afterwards.' },
          { name: 'onClose', type: '() => void', description: 'Shows a close button.' },
          { name: 'className', type: 'string', description: '' },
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
      <Example
        title='Levels'
        description='info (default), success, warning and danger; warning and danger use role alert.'
        code={region(raw, 'AlertLevels')}
      >
        <ex.AlertLevels />
      </Example>
      <Example
        title='With title'
        description='A bold title with the message below - or a title alone.'
        code={region(raw, 'AlertTitles')}
      >
        <ex.AlertTitles />
      </Example>
      <Example
        title='Dismissible'
        description='onDismiss shows a close button; the parent removes the alert.'
        code={region(raw, 'AlertDismiss')}
      >
        <ex.AlertDismiss />
      </Example>
      <Example
        title='With action'
        description='action is shown at the end, also together with onDismiss.'
        code={region(raw, 'AlertActions')}
      >
        <ex.AlertActions />
      </Example>
      <Example
        title='Without icon'
        description='showIcon={false} for quiet hints.'
        code={region(raw, 'AlertNoIcon')}
      >
        <ex.AlertNoIcon />
      </Example>
      <Example
        title='Validation summary'
        description='Submit the empty form: the Alert sums up, the FormFields mark each field.'
        code={region(raw, 'AlertInForm')}
      >
        <ex.AlertInForm />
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
          { name: 'className', type: 'string', description: 'Classes of the panel.' },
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
      <Example
        title='Values'
        description='value from 0 to max (default 100).'
        code={region(raw, 'ProgressValues')}
        layout='column'
      >
        <ex.ProgressValues />
      </Example>
      <Example
        title='Own maximum'
        description='max counts records instead of percent; showValue still shows the percentage.'
        code={region(raw, 'ProgressMax')}
        layout='column'
      >
        <ex.ProgressMax />
      </Example>
      <Example
        title='Indeterminate'
        description='Without value the bar runs while the duration is unknown.'
        code={region(raw, 'ProgressIndeterminate')}
        layout='column'
      >
        <ex.ProgressIndeterminate />
      </Example>
      <Example title='Sizes' code={region(raw, 'ProgressSizes')} layout='column'>
        <ex.ProgressSizes />
      </Example>
      <Example
        title='Levels'
        description='primary (default), success when done, warning and danger for critical values.'
        code={region(raw, 'ProgressLevels')}
        layout='column'
      >
        <ex.ProgressLevels />
      </Example>
      <Example
        title='Label, value, description'
        description='Without a label the bar is announced as "Progress".'
        code={region(raw, 'ProgressLabels')}
        layout='column'
      >
        <ex.ProgressLabels />
      </Example>
      <Example
        title='From start to result'
        description='Indeterminate while preparing, then determinate, then success or danger.'
        code={region(raw, 'ProgressFlow')}
        layout='column'
      >
        <ex.ProgressFlow />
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
          { name: 'className', type: 'string', description: 'Classes of the outer element.' },
        ]}
      />
    </Section>
  </DocPage>
)
