
"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ChartPoint = {
  date: string;
  members: number;
  orders: number;
};

export default function AdminCharts({
  data,
}: {
  data: ChartPoint[];
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-2xl border border-[#00A86B]/20 bg-[#000000] p-5">
        <div className="mb-6">
          <h2 className="font-semibold text-white">Member Growth</h2>
          <p className="mt-1 text-sm text-gray-500">
            New registrations over the last 7 days
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="memberFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00A86B" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00A86B" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid stroke="#333333" strokeDasharray="3 3" />

              <XAxis dataKey="date" stroke="#A3A3A3" fontSize={12} />

              <YAxis allowDecimals={false} stroke="#A3A3A3" fontSize={12} />

              <Tooltip
                contentStyle={{
                  background: "#1A1A1A",
                  border: "1px solid #00A86B",
                  borderRadius: 10,
                  color: "#FFFFFF",
                }}
              />

              <Area
                type="monotone"
                dataKey="members"
                name="New members"
                stroke="#00A86B"
                strokeWidth={2}
                fill="url(#memberFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-[#A6842E]/20 bg-[#000000] p-5">
        <div className="mb-6">
          <h2 className="font-semibold text-white">Presale Orders</h2>
          <p className="mt-1 text-sm text-gray-500">
            Orders created over the last 7 days
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid stroke="#333333" strokeDasharray="3 3" />

              <XAxis dataKey="date" stroke="#A3A3A3" fontSize={12} />

              <YAxis allowDecimals={false} stroke="#A3A3A3" fontSize={12} />

              <Tooltip
                contentStyle={{
                  background: "#1A1A1A",
                  border: "1px solid #A6842E",
                  borderRadius: 10,
                  color: "#FFFFFF",
                }}
              />

              <Bar
                dataKey="orders"
                name="Orders"
                fill="#D9C266"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
