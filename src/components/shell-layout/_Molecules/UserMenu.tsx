import React, { useState } from 'react'
import Button from '../../../controls/Button'
import { cx } from '../../../controls/controlStyles'
import Drawer from '../../../controls/Drawer'
import { MenuItem, MenuList } from '../../../controls/MenuButton'
import Popover from '../../../controls/Popover'
import Tooltip from '../../../controls/Tooltip'
import Icon from '../../../icons/Icon'
import { ColorMode } from '../ShellSettings'
import { ShellUser } from '../ShellMenu'

/** two letters of a name: 'Anna Berg' -> 'AB', 'anna.berg@x.de' -> 'AB', 'admin' -> 'AD', '4711' -> '' */
export function initialsOf(name: string | undefined): string {
  const words: string[] = (name ?? '')
    .replace(/@.*$/, '')
    .split(/[\s._-]+/)
    .filter((w) => /\p{L}/u.test(w)) // ids without letters have no initials
  if (words.length == 0) return ''
  if (words.length == 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

/**
 * Avatar of the user with a menu: who is signed in, dark mode, the appearance settings (in a
 * side panel) and signing in or out. Without a user only the settings.
 */
const UserMenu: React.FC<{
  user?: ShellUser
  colorMode: ColorMode
  setColorMode: (colorMode: ColorMode) => void
  /** the appearance settings; without them no 'Appearance' entry */
  appearance?: React.ReactNode
}> = ({ user, colorMode, setColorMode, appearance }) => {
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const dark: boolean = colorMode == ColorMode.Dark
  const initials: string = user?.signedIn ? initialsOf(user.name) : ''
  const label: string = user?.signedIn
    ? `${user.name || 'Signed in'} - account and settings`
    : user
      ? 'Not signed in - account and settings'
      : 'Settings'

  const items: MenuItem[] = [
    {
      label: dark ? 'Light mode' : 'Dark mode',
      icon: <Icon name={dark ? 'sun' : 'moon'} />,
      onClick: () => setColorMode(dark ? ColorMode.Light : ColorMode.Dark),
    },
  ]
  if (appearance)
    items.push({
      label: 'Appearance…',
      icon: <Icon name='palette' />,
      onClick: () => setAppearanceOpen(true),
    })
  if (user?.signedIn && user.onSignOut)
    items.push({
      label: 'Sign out',
      icon: <Icon name='log-out' />,
      onClick: user.onSignOut,
      separatorBefore: true,
    })
  if (user && !user.signedIn && user.onSignIn)
    items.push({
      label: 'Sign in',
      icon: <Icon name='log-in' />,
      onClick: user.onSignIn,
      separatorBefore: true,
    })

  return (
    <>
      <Popover
        placement='bottom-end'
        unstyled
        content={(close) => (
          <div className='min-w-56 rounded-panel border border-border bg-surface-raised text-fg shadow-overlay'>
            {user && (
              <div className='flex items-center gap-3 border-b border-border px-3 py-2.5'>
                <span
                  aria-hidden='true'
                  className='flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-sm font-semibold text-primary-text'
                >
                  {initials || <Icon name='user' size={18} />}
                </span>
                <div className='flex min-w-0 flex-col'>
                  <span className='truncate text-sm font-semibold'>
                    {user.signedIn ? user.name || 'Signed in' : 'Not signed in'}
                  </span>
                  {user.signedIn && user.detail && (
                    <span className='truncate text-xs text-fg-muted'>{user.detail}</span>
                  )}
                </div>
              </div>
            )}
            <div role='menu' aria-label={label}>
              <MenuList items={items} close={close} />
            </div>
          </div>
        )}
      >
        <TriggerButton label={label}>
          {initials ? (
            <span className='flex size-7 items-center justify-center rounded-full bg-primary-subtle text-xs font-semibold text-primary-text'>
              {initials}
            </span>
          ) : (
            <Icon name={user ? 'circle-user-round' : 'settings'} size={18} />
          )}
        </TriggerButton>
      </Popover>
      {appearance && (
        <Drawer
          open={appearanceOpen}
          onClose={() => setAppearanceOpen(false)}
          title='Appearance'
          description='Applies to this browser.'
          size='medium'
          footer={
            <Button variant='primary' onClick={() => setAppearanceOpen(false)}>
              Done
            </Button>
          }
        >
          {appearance}
        </Drawer>
      )}
    </>
  )
}

/** a button of the top bar: control height, square, tooltip; holds the ref of a Popover */
export const TriggerButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
>(function TriggerButton({ label, children, className, ...rest }, ref) {
  return (
    <Tooltip content={label}>
      <button
        ref={ref}
        type='button'
        aria-label={label}
        className={cx(
          'relative inline-flex h-control min-w-[var(--us-control-height)] shrink-0 items-center justify-center rounded-control px-1 text-fg-muted transition-colors',
          'hover:bg-hover hover:text-fg focus-visible:ushell-focus aria-expanded:bg-selected aria-expanded:text-fg',
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    </Tooltip>
  )
})

export default UserMenu
