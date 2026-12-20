import React from 'react'
import { Example, Prose } from './docs/docsKit'

/**
 * Page of the older playground examples (title, explanation, demos with source code), now in the
 * layout of the documentation (docs/docsKit).
 */
const DocComponent: React.FC<{
  title: string
  subTitle: string
  explanation: string | JSX.Element
  demos: {
    demoTitle: string
    demoExplanation: string
    demoComponent: JSX.Element
    sourceCode: string
  }[]
}> = ({ title, subTitle, explanation, demos }) => {
  return (
    <div className='flex w-full flex-col gap-8'>
      <header className='flex flex-col gap-2 border-b border-border pb-6'>
        <div className='flex items-center gap-3'>
          <h1 className='m-0 text-3xl font-semibold tracking-tight text-fg'>{title}</h1>
          <span className='rounded-control bg-surface-sunken px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-fg-muted'>
            legacy
          </span>
        </div>
        <p className='m-0 text-base text-fg-muted'>{subTitle}</p>
      </header>
      <Prose>{typeof explanation == 'string' ? <p>{explanation}</p> : explanation}</Prose>
      {demos.map((d, i) => (
        <Example key={i} title={d.demoTitle} description={d.demoExplanation} code={d.sourceCode} layout='free'>
          {d.demoComponent}
        </Example>
      ))}
    </div>
  )
}

export default DocComponent
