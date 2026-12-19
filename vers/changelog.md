# Change log
This files contains a version history including all changes relevant for semantic Versioning...

*(it is automatically maintained using the ['KornSW-VersioningUtil'](https://github.com/KornSW/VersioningUtil))*




## Upcoming Changes

 - Breaking Change: importing the package no longer injects CSS. Consumers import `ushell-common-components/dist/theme.css` (U-Shell theme as Tailwind 4 `@theme`, colors as CSS variables) and, for a complete app, `dist/base.css`; `dist/index.css` only contains the classes the components use
 - Breaking Change: build target ES2020 and Tailwind 4 (requires Chrome/Edge 111+, Safari 16.4+, Firefox 128+)
 - New Feature: input validation for guifad input fields, keyboard navigation and search in Dropdown/DropdownSelect/DropdownMultiSelect, tooltips (tippyjs), keyboard navigation and right-click hook in TreeView (PR #4)
 - New Feature: the package index exports all building blocks for module UIs and for the shell (shell menu, menu state, shell settings, GuifadModule, LocalStoreDataSource, Modal, TabControl and more); no deep imports into dist/esm or dist/cjs needed
 - New Feature: component playground without Create React App (`npm run demo`)
 - react and react-dom are peer dependencies (^18.2.0); unused and legacy dependencies removed
 - Fix: FUSE filter operator `==` instead of `=` (master-detail navigation in guifad failed)
 - Fix: failing data requests crashed the shell (`null.sort`) instead of showing an error
 - Fix: lookup values were not shown in guifad tables and editors
 - Fix: guifad crashed on layouts from JSON without `partitions`/`fields`/`fieldLayouts`
 - EntitySchemaService: improved entity generation (PR #4)
 - Tests with Vitest and React Testing Library



## v 1.3.42
released **2026-03-12**, including:
 - new revision without significant changes



## v 1.3.41
released **2025-12-09**, including:
 - new revision without significant changes



## v 1.3.40
released **2025-07-16**, including:
 - new revision without significant changes



## v 1.3.39
released **2025-07-04**, including:
 - new revision without significant changes



## v 1.3.38
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.37
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.36
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.35
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.34
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.33
released **2025-06-05**, including:
 - new revision without significant changes



## v 1.3.32
released **2025-05-29**, including:
 - new revision without significant changes



## v 1.3.31
released **2025-05-23**, including:
 - new revision without significant changes



## v 1.3.30
released **2025-05-20**, including:
 - new revision without significant changes



## v 1.3.29
released **2025-05-12**, including:
 - new revision without significant changes



## v 1.3.28
released **2025-05-01**, including:
 - new revision without significant changes



## v 1.3.27
released **2025-04-30**, including:
 - new revision without significant changes



## v 1.3.26
released **2025-04-30**, including:
 - new revision without significant changes



## v 1.3.25
released **2025-04-29**, including:
 - new revision without significant changes



## v 1.3.24
released **2025-04-27**, including:
 - new revision without significant changes



## v 1.3.23
released **2025-04-27**, including:
 - new revision without significant changes



## v 1.3.22
released **2025-04-27**, including:
 - new revision without significant changes



## v 1.3.21
released **2025-04-25**, including:
 - new revision without significant changes



## v 1.3.20
released **2025-04-23**, including:
 - new revision without significant changes



## v 1.3.19
released **2025-04-23**, including:
 - new revision without significant changes



## v 1.3.18
released **2025-04-13**, including:
 - new revision without significant changes



## v 1.3.17
released **2025-03-27**, including:
 - new revision without significant changes



## v 1.3.16
released **2025-03-26**, including:
 - new revision without significant changes



## v 1.3.15
released **2025-03-23**, including:
 - new revision without significant changes



## v 1.3.14
released **2025-03-22**, including:
 - new revision without significant changes



## v 1.3.13
released **2025-03-16**, including:
 - new revision without significant changes



## v 1.3.12
released **2025-03-16**, including:
 - new revision without significant changes



## v 1.3.11
released **2025-03-16**, including:
 - new revision without significant changes



## v 1.3.10
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.9
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.8
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.7
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.6
released **2025-03-11**, including:
 - new revision without significant changes



## v 1.3.5
released **2025-03-09**, including:
 - new revision without significant changes



## v 1.3.4
released **2025-03-08**, including:
 - new revision without significant changes



## v 1.3.3
released **2025-03-08**, including:
 - new revision without significant changes



## v 1.3.2
released **2025-03-06**, including:
 - new revision without significant changes



## v 1.3.1
released **2025-03-06**, including:
 - new revision without significant changes



## v 1.3.0
released **2025-03-06**, including:
 - **new Feature**s: Application Areas, Filter in Application Navigation, Application Breadcrumb



## v 1.2.186
released **2025-01-26**, including:
 - new revision without significant changes



## v 1.2.185
released **2025-01-25**, including:
 - new revision without significant changes



## v 1.2.184
released **2025-01-22**, including:
 - new revision without significant changes



## v 1.2.183
released **2025-01-22**, including:
 - new revision without significant changes



## v 1.2.182
released **2025-01-21**, including:
 - new revision without significant changes



## v 1.2.181
released **2024-11-25**, including:
 - new revision without significant changes



## v 1.2.180
released **2024-11-22**, including:
 - new revision without significant changes



## v 1.2.179
released **2024-11-21**, including:
 - new revision without significant changes



## v 1.2.178
released **2024-11-21**, including:
 - new revision without significant changes



## v 1.2.177
released **2024-11-19**, including:
 - new revision without significant changes



## v 1.2.176
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.175
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.174
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.173
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.172
released **2024-11-17**, including:
 - new revision without significant changes



## v 1.2.171
released **2024-11-17**, including:
 - new revision without significant changes



## v 1.2.170
released **2024-11-17**, including:
 - new revision without significant changes



## v 1.2.169
released **2024-11-16**, including:
 - new revision without significant changes



## v 1.2.168
released **2024-11-16**, including:
 - new revision without significant changes



## v 1.2.167
released **2024-11-10**, including:
 - new revision without significant changes



## v 1.2.166
released **2024-11-06**, including:
 - new revision without significant changes



## v 1.2.165
released **2024-11-05**, including:
 - new revision without significant changes



## v 1.2.164
released **2024-11-05**, including:
 - new revision without significant changes



## v 1.2.163
released **2024-11-05**, including:
 - new revision without significant changes



## v 1.2.162
released **2024-11-03**, including:
 - new revision without significant changes



## v 1.2.161
released **2024-11-02**, including:
 - new revision without significant changes



## v 1.2.160
released **2024-11-02**, including:
 - new revision without significant changes



## v 1.2.159
released **2024-11-02**, including:
 - new revision without significant changes



## v 1.2.158
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.157
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.156
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.155
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.154
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.153
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.152
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.151
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.150
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.149
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.148
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.147
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.146
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.145
released **2024-10-29**, including:
 - new revision without significant changes



## v 1.2.144
released **2024-10-29**, including:
 - new revision without significant changes



## v 1.2.143
released **2024-10-28**, including:
 - new revision without significant changes



## v 1.2.142
released **2024-10-28**, including:
 - new revision without significant changes



## v 1.2.141
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.140
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.139
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.138
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.137
released **2024-10-26**, including:
 - new revision without significant changes



## v 1.2.136
released **2024-10-26**, including:
 - new revision without significant changes



## v 1.2.135
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.134
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.133
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.132
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.131
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.130
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.129
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.128
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.127
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.126
released **2024-10-23**, including:
 - new revision without significant changes



## v 1.2.125
released **2024-10-23**, including:
 - new revision without significant changes



## v 1.2.124
released **2024-10-23**, including:
 - new revision without significant changes



## v 1.2.123
released **2024-10-22**, including:
 - new revision without significant changes



## v 1.2.122
released **2024-10-22**, including:
 - new revision without significant changes



## v 1.2.121
released **2024-10-22**, including:
 - new revision without significant changes



## v 1.2.120
released **2024-10-20**, including:
 - new revision without significant changes



## v 1.2.119
released **2024-10-20**, including:
 - new revision without significant changes



## v 1.2.118
released **2024-10-19**, including:
 - new revision without significant changes



## v 1.2.117
released **2024-10-19**, including:
 - new revision without significant changes



## v 1.2.116
released **2024-10-19**, including:
 - new revision without significant changes



## v 1.2.115
released **2024-10-17**, including:
 - new revision without significant changes



## v 1.2.114
released **2024-10-16**, including:
 - new revision without significant changes



## v 1.2.113
released **2024-10-16**, including:
 - new revision without significant changes



## v 1.2.112
released **2024-10-16**, including:
 - new revision without significant changes



## v 1.2.111
released **2024-10-13**, including:
 - new revision without significant changes



## v 1.2.110
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.109
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.108
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.107
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.106
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.105
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.104
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.103
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.102
released **2024-10-11**, including:
 - new revision without significant changes



## v 1.2.101
released **2024-10-11**, including:
 - new revision without significant changes



## v 1.2.100
released **2024-10-10**, including:
 - new revision without significant changes



## v 1.2.99
released **2024-10-10**, including:
 - new revision without significant changes



## v 1.2.98
released **2024-10-08**, including:
 - new revision without significant changes



## v 1.2.97
released **2024-10-07**, including:
 - new revision without significant changes



## v 1.2.96
released **2024-10-06**, including:
 - new revision without significant changes



## v 1.2.95
released **2024-10-03**, including:
 - new revision without significant changes



## v 1.2.94
released **2024-10-03**, including:
 - new revision without significant changes



## v 1.2.93
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.92
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.91
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.90
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.89
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.88
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.87
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.86
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.85
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.84
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.83
released **2024-09-26**, including:
 - new revision without significant changes



## v 1.2.82
released **2024-09-26**, including:
 - new revision without significant changes



## v 1.2.81
released **2024-09-26**, including:
 - new revision without significant changes



## v 1.2.80
released **2024-09-25**, including:
 - new revision without significant changes



## v 1.2.79
released **2024-09-23**, including:
 - new revision without significant changes



## v 1.2.78
released **2024-09-21**, including:
 - new revision without significant changes



## v 1.2.77
released **2024-09-21**, including:
 - new revision without significant changes



## v 1.2.76
released **2024-09-21**, including:
 - new revision without significant changes



## v 1.2.75
released **2024-09-15**, including:
 - new revision without significant changes



## v 1.2.74
released **2024-09-11**, including:
 - new revision without significant changes



## v 1.2.73
released **2024-09-09**, including:
 - new revision without significant changes



## v 1.2.72
released **2024-09-07**, including:
 - new revision without significant changes



## v 1.2.71
released **2024-09-07**, including:
 - new revision without significant changes



## v 1.2.70
released **2024-09-05**, including:
 - new revision without significant changes



## v 1.2.69
released **2024-09-03**, including:
 - new revision without significant changes



## v 1.2.68
released **2024-09-03**, including:
 - new revision without significant changes



## v 1.2.67
released **2024-08-07**, including:
 - new revision without significant changes



## v 1.2.66
released **2024-07-27**, including:
 - new revision without significant changes



## v 1.2.65
released **2024-07-27**, including:
 - new revision without significant changes



## v 1.2.64
released **2024-07-25**, including:
 - new revision without significant changes



## v 1.2.63
released **2024-07-24**, including:
 - new revision without significant changes



## v 1.2.62
released **2024-07-18**, including:
 - new revision without significant changes



## v 1.2.61
released **2024-07-18**, including:
 - new revision without significant changes



## v 1.2.60
released **2024-07-15**, including:
 - new revision without significant changes



## v 1.2.59
released **2024-07-14**, including:
 - new revision without significant changes



## v 1.2.58
released **2024-07-14**, including:
 - new revision without significant changes



## v 1.2.57
released **2024-07-14**, including:
 - new revision without significant changes



## v 1.2.56
released **2024-07-09**, including:
 - new revision without significant changes



## v 1.2.55
released **2024-06-11**, including:
 - new revision without significant changes



## v 1.2.54
released **2024-06-10**, including:
 - new revision without significant changes



## v 1.2.53
released **2024-06-10**, including:
 - new revision without significant changes



## v 1.2.52
released **2024-06-04**, including:
 - new revision without significant changes



## v 1.2.51
released **2024-06-04**, including:
 - new revision without significant changes



## v 1.2.50
released **2024-06-03**, including:
 - new revision without significant changes



## v 1.2.49
released **2024-06-03**, including:
 - new revision without significant changes



## v 1.2.48
released **2024-06-03**, including:
 - new revision without significant changes



## v 1.2.47
released **2024-05-13**, including:
 - new revision without significant changes



## v 1.2.46
released **2024-05-13**, including:
 - new revision without significant changes



## v 1.2.45
released **2024-05-13**, including:
 - new revision without significant changes



## v 1.2.44
released **2024-05-12**, including:
 - new revision without significant changes



## v 1.2.43
released **2024-05-11**, including:
 - new revision without significant changes



## v 1.2.42
released **2024-05-11**, including:
 - new revision without significant changes



## v 1.2.41
released **2024-05-11**, including:
 - new revision without significant changes



## v 1.2.40
released **2024-05-09**, including:
 - new revision without significant changes



## v 1.2.39
released **2024-05-09**, including:
 - new revision without significant changes



## v 1.2.38
released **2024-05-05**, including:
 - new revision without significant changes



## v 1.2.37
released **2024-05-05**, including:
 - new revision without significant changes



## v 1.2.36
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.35
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.34
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.33
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.32
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.31
released **2024-05-02**, including:
 - new revision without significant changes



## v 1.2.30
released **2024-05-01**, including:
 - new revision without significant changes



## v 1.2.29
released **2024-04-29**, including:
 - new revision without significant changes



## v 1.2.28
released **2024-04-29**, including:
 - new revision without significant changes



## v 1.2.27
released **2024-04-26**, including:
 - new revision without significant changes



## v 1.2.26
released **2024-04-26**, including:
 - new revision without significant changes



## v 1.2.25
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.24
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.23
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.22
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.21
released **2024-04-22**, including:
 - new revision without significant changes



## v 1.2.20
released **2024-04-22**, including:
 - new revision without significant changes



## v 1.2.19
released **2024-04-21**, including:
 - new revision without significant changes



## v 1.2.18
released **2024-04-21**, including:
 - new revision without significant changes



## v 1.2.17
released **2024-04-21**, including:
 - new revision without significant changes



## v 1.2.16
released **2024-04-20**, including:
 - new revision without significant changes



## v 1.2.15
released **2024-04-20**, including:
 - new revision without significant changes



## v 1.2.14
released **2024-04-19**, including:
 - new revision without significant changes



## v 1.2.13
released **2024-04-19**, including:
 - new revision without significant changes



## v 1.2.12
released **2024-04-19**, including:
 - new revision without significant changes



## v 1.2.11
released **2024-04-18**, including:
 - new revision without significant changes



## v 1.2.10
released **2024-04-18**, including:
 - new revision without significant changes



## v 1.2.9
released **2024-04-18**, including:
 - new revision without significant changes



## v 1.2.8
released **2024-04-16**, including:
 - new revision without significant changes



## v 1.2.7
released **2023-12-07**, including:
 - new revision without significant changes



## v 1.2.6
released **2023-11-12**, including:
 - new revision without significant changes



## v 1.2.5
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.4
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.3
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.2
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.1
released **2023-10-14**, including:
 - new revision without significant changes



## v 1.2.0
released **2023-10-13**, including:
 - **new Feature**



## v 1.1.22
 - update

## v 1.0.21
 - last version before change log was added



