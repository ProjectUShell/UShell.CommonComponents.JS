// the docs show the source code of each example: require('!!raw-loader!./Example.tsx')
declare module '!!raw-loader!*' {
  const content: string
  export default content
}
declare const require: (path: string) => { default: string }
