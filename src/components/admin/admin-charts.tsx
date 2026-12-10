"use client";

import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export function AdminCharts({
  rolesData,
  flowData,
}: {
  rolesData: { role: string; count: number }[];
  flowData: { week: string; jobs: number; applications: number; bookings: number }[];
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
        <h3 className="mb-4 text-sm font-semibold">Users by role (live)</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={rolesData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
            <XAxis dataKey="role" tick={{ fontSize: 10, fill: "var(--muted)" }} interval={0} angle={-28} textAnchor="end" height={54} />
            <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: "var(--ink)" }}
            />
            <Bar dataKey="count" fill="var(--gold)" radius={[6, 6, 0, 0]} name="users" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
        <h3 className="mb-4 text-sm font-semibold">Marketplace activity (last 8 weeks)</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={flowData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
            <XAxis dataKey="week" tick={{ fontSize: 10, fill: "var(--muted)" }} />
            <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: "var(--ink)" }}
            />
            <Bar dataKey="jobs" fill="var(--gold)" radius={[6, 6, 0, 0]} name="jobs posted" />
            <Bar dataKey="applications" fill="var(--green)" radius={[6, 6, 0, 0]} name="applications" />
            <Bar dataKey="bookings" fill="var(--red)" radius={[6, 6, 0, 0]} name="bookings" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
