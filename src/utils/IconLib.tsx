import React from 'react'
import Icon from '../icons/Icon'

/**
 * Icon for the `iconKey` of a command or an `iconName`: names of the icon set, of Font Awesome (`fa-user`)
 * or PrimeIcons, and the former names (`moneystack`, ...). Empty for unknown names. In own code use `<Icon>`.
 */
export function getIcon(iconKey: string, size: number | string = '1.5rem'): React.JSX.Element {
  if (!iconKey) return <></>
  return typeof size == 'number' ? (
    <Icon name={iconKey} size={size} />
  ) : (
    <Icon name={iconKey} size={24} style={{ width: size, height: size }} />
  )
}
