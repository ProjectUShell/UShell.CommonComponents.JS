import React from 'react'
import Icon from '../../../icons/Icon'

/** the icons of the GuiFAD pattern (⚫ anchor, 🗀 1:N, 🗎 1:1, ☰ stack, 🝗 structure, 🔎 list, ▥ details) */

/** ⚫ the current (anchor) entity */
export const AnchorIcon = () => <Icon name='circle' filled className='scale-50' />
/** 🗀 a 1:N relation (sub entity list) */
export const SubListIcon = () => <Icon name='folder' />
/** 🗎 a 1:1 / 1:0..1 relation (single sub entity) */
export const SubEntityIcon = () => <Icon name='file-text' />
/** ☰ navigation stack */
export const StackIcon = () => <Icon name='menu' />
/** 🝗 structure */
export const StructureIcon = () => <Icon name='list-tree' />
/** 🔎 navigation search list */
export const SearchListIcon = () => <Icon name='search' />
/** ▥ entity details */
export const DetailsIcon = () => <Icon name='id-card' />
/** ← back */
export const BackIcon = () => <Icon name='arrow-left' />
/** ⮌ entities referring to a lookup entity (looks different from the sub entity folders) */
export const ReferrerIcon = () => <Icon name='folder-symlink' />
