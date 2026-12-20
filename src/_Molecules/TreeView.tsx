import React, { useMemo } from 'react'
import TreeView, { TreeNode, TreeNodeRenderData, ExpandTrigger } from '../controls/TreeView'

/**
 * @deprecated The TreeView moved to `controls/TreeView` (import `TreeView` from the package index).
 * This path stays for modules that import it directly; `TreeView` here is the new control, which
 * still accepts the former props (nodes, onNodeSelected, selectedNode, setSelectedNode, ...).
 */

function pushIntoNodes(
  nodes: TreeNode[],
  path: string[],
  d: any,
  keyField: string,
  currentPath: string,
  renderColumn?: (d: any, c: string) => JSX.Element,
) {
  if (path.length == 0) {
    nodes.push({
      id: d[keyField],
      name: d[keyField],
      children: [],
      render: renderColumn
        ? (c: string) => renderColumn(d, c)
        : (c: string) => <div>{d[keyField]}</div>,
      type: 'file',
      onSelected: () => {},
      onContextMenu: () => {},
    })
    return
  }
  const currentPathEntry = path[0]
  const remainingPath: string[] = path.slice(1)
  let existingNode: TreeNode | undefined = nodes.find((n) => n.name == currentPathEntry)
  currentPath = currentPath += '/' + currentPathEntry
  if (!existingNode) {
    existingNode = {
      name: currentPathEntry,
      children: [],
      id: currentPath,
      render: (c: string) => <div>{c}</div>,
      type: remainingPath.length > 0 ? 'folder' : 'file',
      onSelected: () => {},
      onContextMenu: () => {},
    }
    nodes.push(existingNode)
  }
  pushIntoNodes(existingNode.children, remainingPath, d, keyField, currentPath, renderColumn)
}

/**
 * @deprecated Tree from flat records with a path field ('a/b/c').
 * Build `TreeItem`s and use `TreeView` instead.
 */
export const TreeView1: React.FC<{
  data: any[]
  pathField: string
  keyField: string
  renderColumn?: (d: any, c: string) => JSX.Element
}> = ({ data, pathField, keyField, renderColumn }) => {
  const nodes = useMemo(() => {
    const result: TreeNode[] = []
    data.forEach((d) => {
      const path: string[] = d[pathField].split('/')
      pushIntoNodes(result, path, d, keyField, '', renderColumn)
    })
    return result
  }, [data])
  return <TreeView nodes={nodes}></TreeView>
}

export default TreeView
export { TreeNode, TreeNodeRenderData }
export type { ExpandTrigger }
