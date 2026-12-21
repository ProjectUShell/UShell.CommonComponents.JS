import React from 'react'
import NewDashboard from '../../../boards/Dashboard'
import { DashboardData } from '../DashboardData'

/** @deprecated former props; use `Dashboard` from the package root (cards with width and height) */
const Dashboard: React.FC<{ data: DashboardData }> = ({ data }) => (
  <NewDashboard
    title={data.title}
    cards={data.entires
      .map((e, i) => ({ e, i }))
      .sort((a, b) => a.e.row - b.e.row || a.e.column - b.e.column || a.i - b.i)
      .map(({ e, i }) => ({
        id: `${i}-${e.title}`,
        title: e.title,
        render: () => (e.render ? e.render() : null),
      }))}
  />
)

export default Dashboard
