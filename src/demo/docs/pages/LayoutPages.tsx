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
import * as ex from '../examples/LayoutExamples'

const raw: string = require('!!raw-loader!../examples/LayoutExamples.tsx').default

/** one example: the component of the examples file with the same name, its source as code */
const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  layout?: 'row' | 'column' | 'free'
}> = ({ name, title, description, layout }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout={layout} code={region(raw, name)}>
      <Component />
    </Example>
  )
}

// ================================================================== Card

export const CardPage = () => (
  <DocPage
    title='Card'
    status='new'
    lead='Container for related content: a record summary, a key figure, a settings group or a choice between options.'
    imports={['Card']}
  >
    <Section title='Examples'>
      <E
        name='CardBasic'
        title='Basic'
        description='title and description; a card can also have no header.'
      />
      <E
        name='CardVariants'
        title='Variants'
        description="variant='outlined' | 'elevated' | 'filled'."
      />
      <E
        name='CardParts'
        title='Icon, actions and footer'
        description='actions right of the title, footer below a line.'
      />
      <E
        name='CardMedia'
        title='Media'
        description='media - content above the header without padding (chart, image).'
      />
      <E name='CardPadding' title='Padding' description="padding='none' | 'compact' | 'normal'." />
      <E
        name='CardClickable'
        title='Clickable and selected'
        description='onClick makes the whole card a button (Enter/Space); selected marks the choice; disabled.'
      />
      <E
        name='CardCollapsible'
        title='Collapsible'
        description='collapsible - the header opens and closes the body; defaultCollapsed / collapsed + onCollapsedChange.'
        layout='column'
      />
      <E
        name='CardKpis'
        title='Key figures'
        description='Compact cards in a grid for a dashboard row.'
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'One topic per card.',
          'Put the most important action into the footer or the header.',
        ]}
        donts={[
          'Buttons inside a clickable card.',
          'Cards inside cards - use a Divider or headings.',
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'title / description / icon', type: 'ReactNode', description: 'Header.' },
          { name: 'actions', type: 'ReactNode', description: 'Right of the title.' },
          { name: 'footer', type: 'ReactNode', description: 'Bottom row, right aligned.' },
          { name: 'media', type: 'ReactNode', description: 'Top, without padding.' },
          {
            name: 'variant',
            type: "'outlined' | 'elevated' | 'filled'",
            default: "'outlined'",
            description: '',
          },
          {
            name: 'padding',
            type: "'none' | 'compact' | 'normal'",
            default: "'normal'",
            description: '',
          },
          { name: 'onClick', type: '(event) => void', description: 'Makes the card a button.' },
          { name: 'selected / disabled', type: 'boolean', default: 'false', description: '' },
          {
            name: 'collapsible / collapsed / defaultCollapsed / onCollapsedChange',
            type: 'boolean',
            description: 'The header opens and closes the body.',
          },
          {
            name: 'headingLevel',
            type: '2 - 6',
            default: '3',
            description: 'Level of the title heading.',
          },
          { name: 'bodyClassName / className', type: 'string', description: '' },
          { name: '...', type: 'HTMLAttributes', description: 'id, aria-*, data-*, ...' },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== Toolbar

export const ToolbarPage = () => (
  <DocPage
    title='Toolbar'
    status='new'
    lead='Row of commands for a view: New, Edit, Delete, Export. One tab stop, arrow keys between the commands, and commands that do not fit move into a "More" menu.'
    imports={['Toolbar', 'ToolbarItem']}
  >
    <Section title='Examples'>
      <E
        name='ToolbarBasic'
        title='Commands with icons'
        description='The primary command first; separators group.'
      />
      <E
        name='ToolbarIconOnly'
        title='Icon only'
        description='iconOnly - the label becomes the tooltip and the accessible name.'
      />
      <E
        name='ToolbarToggles'
        title='Toggles'
        description="type: 'toggle' + pressed - e.g. view switches or a filter."
      />
      <E
        name='ToolbarEnd'
        title='End items and bordered'
        description="endItems are aligned right; variant='bordered'."
      />
      <E
        name='ToolbarCustom'
        title='Custom content'
        description="type: 'custom' + render - e.g. a switch."
      />
      <E
        name='ToolbarOverflow'
        title='Overflow'
        description='Narrow the toolbar: commands move into the "More" menu, by priority.'
        layout='column'
      />
      <E
        name='ToolbarSizes'
        title='Sizes'
        description="size='small' | 'medium' | 'large'."
        layout='column'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'items / endItems',
            type: 'ToolbarItem[]',
            description:
              "{ id, label, icon?, onClick?, disabled?, variant?, type?: 'button' | 'toggle' | 'separator' | 'custom', pressed?, iconOnly?, render?, priority?: 'high' | 'normal' | 'low', danger? }",
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '',
          },
          {
            name: 'overflow',
            type: 'boolean',
            default: 'true',
            description: 'Moves commands that do not fit into a menu.',
          },
          { name: 'overflowLabel', type: 'string', default: "'More actions'", description: '' },
          { name: 'variant', type: "'plain' | 'bordered'", default: "'plain'", description: '' },
          { name: 'aria-label', type: 'string', description: 'Name of the toolbar.' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Into / out of the toolbar (one stop).'],
          ['← / →', 'Previous / next command (wraps around).'],
          ['Home / End', 'First / last command.'],
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== Divider

export const DividerPage = () => (
  <DocPage
    title='Divider'
    status='new'
    lead='Separating line between sections or between groups of buttons.'
    imports={['Divider']}
  >
    <Section title='Examples'>
      <E
        name='DividerExample'
        title='Line, dashed, label, vertical'
        description="label with labelPosition 'center' | 'start'; orientation='vertical' inside a flex row."
        layout='column'
      />
      <E
        name='DividerSpacing'
        title='Spacing'
        description="spacing='none' | 'small' | 'medium' | 'large'."
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'orientation',
            type: "'horizontal' | 'vertical'",
            default: "'horizontal'",
            description: '',
          },
          { name: 'label', type: 'ReactNode', description: 'Text in the line.' },
          {
            name: 'labelPosition',
            type: "'start' | 'center'",
            default: "'center'",
            description: '',
          },
          { name: 'variant', type: "'solid' | 'dashed'", default: "'solid'", description: '' },
          {
            name: 'spacing',
            type: "'none' | 'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '',
          },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== PageHeader

export const PageHeaderPage = () => (
  <DocPage
    title='PageHeader'
    status='new'
    lead='Head of a page or workspace: where am I (breadcrumb, title), what is it (description, status, key facts) and what can I do (actions).'
    imports={['PageHeader']}
  >
    <Section title='Examples'>
      <E
        name='PageHeaderFull'
        title='Everything'
        description='breadcrumb, status, description, meta and actions.'
      />
      <E
        name='PageHeaderTabs'
        title='Back button and tabs'
        description='onBack; the tabs of the page go into children.'
      />
      <E
        name='PageHeaderSizes'
        title='Sizes and icon'
        description="size='small' | 'medium' | 'large'; icon."
        layout='column'
      />
      <E
        name='PageHeaderSticky'
        title='Sticky'
        description='sticky - stays at the top of the scroll container.'
      />
      <E name='PageHeaderPlain' title='Without divider' description='divider={false}.' />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'title', type: 'ReactNode', description: 'Required.' },
          {
            name: 'description / meta',
            type: 'ReactNode',
            description: 'meta: a row of key facts.',
          },
          { name: 'breadcrumb', type: 'BreadcrumbItem[]', description: 'Path above the title.' },
          {
            name: 'onBack / backLabel',
            type: '() => void / string',
            default: "'Back'",
            description: 'Back button.',
          },
          {
            name: 'icon / status',
            type: 'ReactNode',
            description: 'status: next to the title (badge).',
          },
          { name: 'actions', type: 'ReactNode', description: 'Buttons on the right.' },
          { name: 'children', type: 'ReactNode', description: 'Below everything, e.g. Tabs.' },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '',
          },
          { name: 'headingLevel', type: '1 | 2 | 3', default: '1', description: '' },
          { name: 'divider', type: 'boolean', default: 'true', description: '' },
          { name: 'sticky', type: 'boolean', default: 'false', description: '' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== SplitPane

export const SplitPanePage = () => (
  <DocPage
    title='SplitPane'
    status='new'
    lead='Two panes with a movable separator: master/detail, navigation and content, editor and preview. Optional collapsing and a stored size.'
    imports={['SplitPane']}
  >
    <Section title='Examples'>
      <E
        name='SplitHorizontal'
        title='Side by side'
        description='defaultSize in px or percent, minSize / maxSize.'
      />
      <E name='SplitVertical' title='One above the other' description="orientation='vertical'." />
      <E
        name='SplitEnd'
        title='Fixed pane on the right'
        description="primary='end' - the right pane keeps its size when the window changes."
      />
      <E
        name='SplitCollapsible'
        title='Collapsible'
        description='collapsible + collapsed / onCollapsedChange; collapsedLabel names the bar.'
      />
      <E
        name='SplitStored'
        title='Stored size'
        description='storageKey keeps size and collapsed state per user (localStorage).'
      />
      <E name='SplitNested' title='Nested' description='A SplitPane inside a pane.' />
      <E
        name='SplitDisabled'
        title='Disabled'
        description='disabled - the separator cannot be moved.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'children', type: '[ReactNode, ReactNode]', description: 'Start and end pane.' },
          {
            name: 'orientation',
            type: "'horizontal' | 'vertical'",
            default: "'horizontal'",
            description: '',
          },
          {
            name: 'primary',
            type: "'start' | 'end'",
            default: "'start'",
            description: 'The pane with the set size.',
          },
          {
            name: 'size / defaultSize',
            type: "number | '30%'",
            default: "'30%'",
            description: 'Size of the primary pane.',
          },
          { name: 'onSizeChange', type: '(px) => void', description: '' },
          {
            name: 'minSize / maxSize',
            type: "number | '80%'",
            default: "120 / '80%'",
            description: '',
          },
          {
            name: 'collapsible / collapsed / defaultCollapsed / onCollapsedChange',
            type: 'boolean',
            description: 'The primary pane can be collapsed.',
          },
          { name: 'collapsedLabel', type: 'string', description: 'Text of the collapsed bar.' },
          { name: 'storageKey', type: 'string', description: 'Stores size and collapsed state.' },
          {
            name: 'aria-label',
            type: 'string',
            default: "'Resize'",
            description: 'Name of the separator.',
          },
          { name: 'disabled', type: 'boolean', default: 'false', description: '' },
          {
            name: 'className / primaryClassName / secondaryClassName',
            type: 'string',
            description: '',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['← / → (↑ / ↓)', 'Moves the separator by 16 px (Shift: 64 px).'],
          ['Home / End', 'Minimum / maximum size.'],
          ['Enter', 'Collapses the pane (collapsible).'],
        ]}
      />
      <Callout title='Building block'>
        The separator is available as <InlineCode>ResizeHandle</InlineCode> for own layouts.
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== EmptyState

export const EmptyStatePage = () => (
  <DocPage
    title='EmptyState'
    status='new'
    lead='Placeholder for a list, table or panel without content: says why it is empty and what the user can do.'
    imports={['EmptyState']}
  >
    <Section title='Examples'>
      <E
        name='EmptyKinds'
        title='Kinds'
        description="kind='empty' | 'search' | 'error' | 'noAccess' | 'done' picks the icon; icon replaces it."
      />
      <E
        name='EmptySizes'
        title='Sizes'
        description="size='small' | 'medium' | 'large'; bordered draws a dashed frame."
      />
      <E name='EmptyInCard' title='Inside a card' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Say what is missing and offer the next step.',
          'Distinguish "nothing yet" from "nothing found".',
        ]}
        donts={['An empty table header without a message.', 'Blame the user.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'title', type: 'ReactNode', description: 'Required.' },
          { name: 'description', type: 'ReactNode', description: '' },
          {
            name: 'kind',
            type: "'empty' | 'search' | 'error' | 'noAccess' | 'done'",
            default: "'empty'",
            description: 'Default icon.',
          },
          { name: 'icon', type: 'ReactNode', description: 'Own icon or illustration.' },
          { name: 'actions', type: 'ReactNode', description: 'Buttons.' },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '',
          },
          { name: 'bordered', type: 'boolean', default: 'false', description: '' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== Skeleton

export const SkeletonPage = () => (
  <DocPage
    title='Skeleton'
    status='new'
    lead='Grey placeholder while content loads - keeps the layout stable and shows what is coming.'
    imports={['Skeleton']}
  >
    <Section title='Examples'>
      <E
        name='SkeletonVariants'
        title='Variants'
        description="variant='text' (with lines) | 'rect' | 'circle'."
      />
      <E
        name='SkeletonComposed'
        title='Composed placeholder'
        description='Shaped like the real content; switch to see both.'
      />
      <E name='SkeletonTable' title='Table rows' />
      <E
        name='SkeletonStatic'
        title='Without animation'
        description='animated={false} (e.g. for reduced motion).'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'variant',
            type: "'text' | 'rect' | 'circle'",
            default: "'text'",
            description: '',
          },
          {
            name: 'lines',
            type: 'number',
            default: '1',
            description: 'Text lines; the last one is shorter.',
          },
          { name: 'width / height', type: 'number | string', description: 'px or CSS size.' },
          { name: 'animated', type: 'boolean', default: 'true', description: '' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <Callout title='Decorative'>
        Skeletons are hidden from screen readers. Mark the loading region with{' '}
        <InlineCode>aria-busy</InlineCode> and announce the state, e.g. with a{' '}
        <InlineCode>Spinner</InlineCode> label.
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== MultiPanelLayout

export const MultiPanelLayoutPage = () => (
  <DocPage
    title='MultiPanelLayout'
    status='stable'
    lead='Workspace layout with a main area and side, top and bottom panels that can be resized, collapsed and moved - the layout of guifad.'
    imports={['MultiPanelLayout', 'PanelItem']}
  >
    <Section title='Examples'>
      <E
        name='MplArrow'
        title='Collapsible with arrows'
        description="Default: leftCollapsedMode / rightCollapsedMode 'arrow'."
      />
      <E
        name='MplSmallBar'
        title='Small bar'
        description="'smallBar' - a collapsed panel leaves a bar to open it again."
      />
      <E
        name='MplTabs'
        title='Panel tabs'
        description="'smallTabs' with PanelItem[] - several panels per side; drag a tab or right-click it to move the panel to the other side (stored under storageKey)."
      />
      <E
        name='MplExternal'
        title='Controlled from outside'
        description="'none' + leftVisible / setLeftVisible."
      />
      <E
        name='MplTopBottom'
        title='Top and bottom panels'
        description='topPanelContent / bottomPanelContent.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'mainContent', type: 'ReactNode', description: 'Required.' },
          {
            name: 'initialLeftPanelContent / initialRightPanelContent',
            type: 'ReactNode | PanelItem[]',
            description: 'PanelItem: { title, icon, content }.',
          },
          { name: 'topPanelContent / bottomPanelContent', type: 'ReactNode', description: '' },
          {
            name: 'leftCollapsedMode / rightCollapsedMode',
            type: "'arrow' | 'smallBar' | 'smallTabs' | 'none'",
            default: "'arrow'",
            description: '',
          },
          {
            name: 'leftCollapsable / rightCollapsable',
            type: 'boolean',
            default: 'true',
            description: '',
          },
          {
            name: 'leftVisible / rightVisible / setLeftVisible / setRightVisible',
            type: 'boolean / (v) => void',
            description: "For mode 'none'.",
          },
          {
            name: 'storageKey',
            type: 'string',
            default: "'multiPanelLayout'",
            description: 'Stores which panel is on which side.',
          },
          {
            name: 'classNameButtons / classNameSplitter / classNameBorder',
            type: 'string',
            description: 'Extra classes.',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Reaches the panel buttons and the splitters.'],
          ['Arrows on a splitter', 'Resizes the panel by 16 px (Shift: 64 px).'],
        ]}
      />
    </Section>
  </DocPage>
)
