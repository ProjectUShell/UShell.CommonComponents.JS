/* Moving entries and choosing free times, with the mouse and the keyboard; shared by Calendar and Timeline. */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DAY, Entry, shiftSpan } from './calendarModel'

/** a point of the calendar */
export interface Place {
  day: number
  /** minute of the day; null: only days count here */
  minute: number | null
  /** index of the row */
  row?: number
}
export interface Draft {
  id: string
  start: number
  end: number
  row?: number
}
export interface Selection {
  start: number
  end: number
  allDay: boolean
  row?: number
}
export type EditMode = 'move' | 'start' | 'end'

interface Options {
  entries: Entry[]
  root: React.RefObject<HTMLElement | null>
  /** steps of the time in minutes */
  snap: number
  locate: (x: number, y: number) => Place | null
  canEdit: (entry: Entry, mode: EditMode) => boolean
  /** false: the entry cannot be there */
  accepts: (entry: Entry, draft: Draft, mode: EditMode) => boolean
  commit: (entry: Entry, draft: Draft, mode: EditMode) => void
  onSelect?: (selection: Selection) => void
  onOpen?: (entry: Entry) => void
  /** what an arrow key does with a picked up entry */
  step: (key: string, entry: Entry) => { minutes?: number; rows?: number } | null
  rowOf?: (entry: Entry) => number
  rowCount?: number
  describe: (entry: Entry, draft: Draft) => string
  /** an entry left the visible days */
  follow?: (day: number) => void
}

/** pixels before a press becomes a drag */
const threshold = 4

export function useEntryEditing(options: Options) {
  const current = useRef(options)
  current.current = options
  const { entries, root } = options
  const [draft, setDraft] = useState<Draft | null>(null)
  const [grabbed, setGrabbed] = useState<string | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [tabStop, setTabStop] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  /** after a drag the browser reports a click */
  const dragged = useRef(false)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  const nameOf = (e: Entry): string => e.item.title
  const minOf = (e: Entry): number => (e.allDay ? DAY : current.current.snap)

  // ---------------------------------------------------------------- mouse
  function drag(e: React.PointerEvent, move: (x: number, y: number) => void, end: () => void) {
    // with a finger the page is scrolled; entries are changed in the form
    if (e.button != 0 || e.pointerType == 'touch') return
    stop.current?.()
    const { clientX, clientY } = e
    let active = false
    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < threshold) return
      active = true
      dragged.current = true
      ev.preventDefault()
      scrollAt(root.current, ev.clientX, ev.clientY)
      move(ev.clientX, ev.clientY)
    }
    const finish = (commit: boolean) => {
      stop.current?.()
      if (active && commit) end()
      setDraft(null)
      setSelection(null)
      setTimeout(() => (dragged.current = false))
    }
    const onUp = () => finish(true)
    const onCancel = () => finish(false)
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key != 'Escape' || !active) return
      ev.stopPropagation()
      finish(false)
    }
    const noSelection = (ev: Event) => ev.preventDefault()
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('selectstart', noSelection)
    stop.current = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('selectstart', noSelection)
      stop.current = null
    }
  }

  /** the entry at its real place, also while it is shown at another one */
  const stored = (e: Entry): Entry => entries.find((x) => x.id == e.id) ?? e

  function startDrag(e: React.PointerEvent, shownEntry: Entry, mode: EditMode) {
    e.stopPropagation()
    const entry: Entry = stored(shownEntry)
    const o: Options = current.current
    if (!o.canEdit(entry, mode)) return
    const from: Place | null = o.locate(e.clientX, e.clientY)
    if (!from) return
    let next: Draft | null = null
    drag(
      e,
      (x, y) => {
        const to: Place | null = current.current.locate(x, y)
        if (!to) return
        let minutes: number = (to.day - from.day) * DAY
        if (!entry.allDay && to.minute !== null && from.minute !== null)
          minutes += snapTo(to.minute - from.minute, o.snap)
        const wanted: Draft = {
          id: entry.id,
          ...shiftSpan(entry, mode, minutes, minOf(entry)),
          row: mode == 'move' ? to.row : from.row,
        }
        if (!current.current.accepts(entry, wanted, mode)) return
        next = wanted
        setDraft(wanted)
      },
      () => next && commit(entry, next, mode),
    )
  }

  function startSelection(e: React.PointerEvent) {
    const o: Options = current.current
    const from: Place | null = o.onSelect ? o.locate(e.clientX, e.clientY) : null
    if (!from) return
    let next: Selection | null = null
    drag(
      e,
      (x, y) => {
        const to: Place | null = current.current.locate(x, y)
        if (!to) return
        next = selectionOf(from, to, o.snap)
        setSelection(next)
      },
      () => next && current.current.onSelect?.(next),
    )
  }
  /** a click on a free place */
  function clickAt(e: React.MouseEvent) {
    if (dragged.current) return
    const o: Options = current.current
    const place: Place | null = o.onSelect ? o.locate(e.clientX, e.clientY) : null
    if (!place) return
    // half an hour is easier to hit than the steps for moving
    const start: number = Math.floor((place.minute ?? 0) / 30) * 30
    o.onSelect!(
      place.minute === null
        ? selectionOf(place, place, o.snap)
        : {
            start: place.day * DAY + start,
            end: Math.min(place.day * DAY + start + 60, (place.day + 1) * DAY),
            allDay: false,
            row: place.row,
          },
    )
  }

  function commit(entry: Entry, next: Draft, mode: EditMode) {
    const o: Options = current.current
    const sameRow: boolean = next.row === undefined || next.row == o.rowOf?.(entry)
    if (next.start == entry.start && next.end == entry.end && sameRow) return
    setMessage(`${nameOf(entry)}: ${o.describe(entry, next)}.`)
    o.commit(entry, next, mode)
  }

  // ---------------------------------------------------------------- keyboard
  /** an entry is rendered at another place after a move: the focus follows it */
  const followed = useRef<string | null>(null)
  const find = (id: string): HTMLElement | undefined =>
    Array.from(root.current?.querySelectorAll<HTMLElement>('[data-entry]') ?? []).find(
      (x) => x.dataset.entry == id,
    )
  useLayoutEffect(() => {
    const active: Element | null = document.activeElement
    if (followed.current && (!active || active == document.body)) find(followed.current)?.focus()
  })
  useEffect(() => {
    const forget = () => (followed.current = null)
    document.addEventListener('pointerdown', forget, true)
    return () => document.removeEventListener('pointerdown', forget, true)
  }, [])

  function onEntryKeyDown(e: React.KeyboardEvent, entry: Entry) {
    if (e.target != e.currentTarget) return
    const o: Options = current.current
    const { key } = e
    const arrow: boolean = key.startsWith('Arrow')
    if (grabbed == entry.id && draft) {
      if (arrow || [' ', 'Enter', 'Escape', 'Tab', 'PageUp', 'PageDown'].includes(key))
        e.preventDefault()
      e.stopPropagation()
      followed.current = entry.id
      if (key == 'Escape' || key == 'Tab') {
        setGrabbed(null)
        setDraft(null)
        setMessage(`${nameOf(entry)} is back at its place.`)
        o.follow?.(Math.floor(entry.start / DAY))
      } else if (key == ' ' || key == 'Enter') {
        setGrabbed(null)
        setDraft(null)
        const mode: EditMode =
          draft.start == entry.start && draft.row == o.rowOf?.(entry) ? 'end' : 'move'
        commit(entry, draft, mode)
      } else {
        const by = o.step(key, entry)
        if (!by) return
        const mode: EditMode = e.shiftKey ? 'end' : 'move'
        if (!o.canEdit(entry, mode)) return
        const next: Draft = {
          ...draft,
          ...shiftSpan(draft, mode, by.minutes ?? 0, minOf(entry)),
          row:
            draft.row === undefined
              ? undefined
              : Math.max(0, Math.min((o.rowCount ?? 1) - 1, draft.row + (by.rows ?? 0))),
        }
        if (!o.accepts(entry, next, mode)) return
        setDraft(next)
        setMessage(o.describe(entry, next))
        o.follow?.(Math.floor((mode == 'end' ? next.end - 1 : next.start) / DAY))
      }
      return
    }
    if (key == ' ') {
      e.preventDefault()
      if (!o.canEdit(entry, 'move')) return
      followed.current = entry.id
      setGrabbed(entry.id)
      setDraft({ id: entry.id, start: entry.start, end: entry.end, row: o.rowOf?.(entry) })
      setMessage(
        `${nameOf(entry)} picked up. Arrow keys move it, with Shift they change the end, Space drops it, Escape cancels.`,
      )
    } else if (key == 'Enter') {
      e.preventDefault()
      o.onOpen?.(entry)
    } else if (arrow) {
      e.preventDefault()
      e.stopPropagation()
      const shown: string[] = Array.from(
        new Set(
          Array.from(root.current?.querySelectorAll<HTMLElement>('[data-entry]') ?? []).map(
            (x) => x.dataset.entry!,
          ),
        ),
      )
      const order: string[] = entries.map((x) => x.id).filter((id) => shown.includes(id))
      const by: number = key == 'ArrowRight' || key == 'ArrowDown' ? 1 : -1
      const next: string | undefined = order[order.indexOf(entry.id) + by]
      if (next) find(next)?.focus()
    }
  }

  const shown: Entry[] =
    draft && !options.rowOf
      ? entries.map((x) => (x.id == draft.id ? { ...x, start: draft.start, end: draft.end } : x))
      : entries
  return {
    /** the entries at the place where they are being moved */
    shown,
    draft,
    selection,
    message,
    tabStop,
    startDrag,
    startSelection,
    clickAt,
    canEdit: (e: Entry): boolean => current.current.canEdit(e, 'end'),
    /** a day chosen with the keyboard */
    selectDay: (day: number) =>
      current.current.onSelect?.({ start: day * DAY, end: (day + 1) * DAY, allDay: true }),
    /** what every entry needs; `first`: tab stop when nothing had the focus yet */
    entryProps: (entry: Entry, first: boolean) => ({
      'data-entry': entry.id,
      tabIndex: (tabStop && entries.some((x) => x.id == tabStop) ? tabStop == entry.id : first)
        ? 0
        : -1,
      onFocus: () => setTabStop(entry.id),
      onBlur: (e: React.FocusEvent) => {
        // the user leaves with the mouse; an entry rendered elsewhere is followed
        if (grabbed == entry.id && e.relatedTarget) {
          setGrabbed(null)
          setDraft(null)
        }
      },
      onKeyDown: (e: React.KeyboardEvent) => onEntryKeyDown(e, stored(entry)),
      onPointerDown: (e: React.PointerEvent) => startDrag(e, entry, 'move'),
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation()
        if (!dragged.current) current.current.onOpen?.(entry)
      },
    }),
    /** being moved, by mouse or keyboard */
    isMoving: (entry: Entry): boolean => draft?.id == entry.id,
  }
}

const snapTo = (minutes: number, snap: number): number => Math.round(minutes / snap) * snap

export function selectionOf(a: Place, b: Place, snap: number): Selection {
  if (a.minute === null || b.minute === null) {
    const first: number = Math.min(a.day, b.day)
    const last: number = Math.max(a.day, b.day)
    return { start: first * DAY, end: (last + 1) * DAY, allDay: true, row: a.row }
  }
  // by time only within the first day
  const minute = (m: number) => a.day * DAY + m
  const from: number = Math.floor(Math.min(a.minute, b.minute) / snap) * snap
  const to: number = Math.ceil(Math.max(a.minute, b.minute) / snap) * snap
  return {
    start: minute(from),
    end: minute(Math.max(to, from + snap)),
    allDay: false,
    row: a.row,
  }
}

/** scrolls a little when the mouse is near the edge */
function scrollAt(root: HTMLElement | null, x: number, y: number) {
  const box: HTMLElement | null = root?.querySelector<HTMLElement>('[data-scroll]') ?? null
  if (!box) return
  const r: DOMRect = box.getBoundingClientRect()
  const near = 24
  if (y > r.bottom - near) box.scrollTop += 12
  else if (y < r.top + near * 3) box.scrollTop -= 12
  if (x > r.right - near) box.scrollLeft += 12
  else if (x < r.left + near) box.scrollLeft -= 12
}
