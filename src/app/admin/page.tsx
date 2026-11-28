
import Link from "next/link";
import { assertAdmin } from "@/lib/adminAuth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { db } from "@/server/db";
import AdminCharts from "./components/AdminCharts";

export const dynamic = "force-dynamic";

function money(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function dateLabel(value: string | number) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function AdminDashboard() {
  await assertAdmin();

  const supabase = getSupabaseAdmin();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    memberCountResult,
    standingCountResult,
    recentMembersResult,
    growthResult,
    firstOrderPage,
  ] = await Promise.all([
    supabase.from("members").select("*", { count: "exact", head: true }),
    supabase
      .from("members")
      .select("*", { count: "exact", head: true })
      .eq("good_standing", true),
    supabase
      .from("members")
      .select("id, pseudonym, email, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("members")
      .select("created_at")
      .gte("created_at", sevenDaysAgo.toISOString()),
    db.orders.list(100, 0),
  ]);

  if (memberCountResult.error) throw memberCountResult.error;
  if (standingCountResult.error) throw standingCountResult.error;
  if (recentMembersResult.error) throw recentMembersResult.error;
  if (growthResult.error) throw growthResult.error;

  const totalMembers = memberCountResult.count ?? 0;
  const goodStanding = standingCountResult.count ?? 0;

  // Load all orders in pages so the total raised is not based only
  // on the most recent page.
  const allOrders = [...firstOrderPage.orders];
  let offset = firstOrderPage.orders.length;

  while (offset < firstOrderPage.total) {
    const page = await db.orders.list(100, offset);
    if (page.orders.length === 0) break;
    allOrders.push(...page.orders);
    offset += page.orders.length;
  }

  const totalOrders = firstOrderPage.total;
  const creditedOrders = allOrders.filter(
    (order) => order.status === "credited"
  );

  const totalRaisedCents = creditedOrders.reduce(
    (sum, order) => sum + Number(order.cents || 0),
    0
  );

  const chartMap = new Map<
    string,
    { date: string; members: number; orders: number }
  >();

  for (let i = 0; i < 7; i++) {
    const day = new Date(sevenDaysAgo);
    day.setDate(sevenDaysAgo.getDate() + i);
    const key = day.toISOString().slice(0, 10);

    chartMap.set(key, {
      date: day.toLocaleDateString("en-US", { weekday: "short" }),
      members: 0,
      orders: 0,
    });
  }

  for (const member of growthResult.data ?? []) {
    const key = new Date(member.created_at).toISOString().slice(0, 10);
    const point = chartMap.get(key);
    if (point) point.members++;
  }

  for (const order of allOrders) {
    const key = new Date(order.createdAt * 1000).toISOString().slice(0, 10);
    const point = chartMap.get(key);
    if (point) point.orders++;
  }

  const chartData = Array.from(chartMap.values());
  const recentOrders = allOrders.slice(0, 5);

  const stats = [
    {
      label: "Total Members",
      value: totalMembers.toLocaleString(),
      note: "Registered members",
      icon: "♙",
    },
    {
      label: "Good Standing",
      value: goodStanding.toLocaleString(),
      note: "Approved members",
      icon: "✓",
    },
    {
      label: "Presale Orders",
      value: totalOrders.toLocaleString(),
      note: "All recorded orders",
      icon: "◇",
    },
    {
      label: "Total Raised",
      value: money(totalRaisedCents),
      note: "Successfully credited orders",
      icon: "$",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] text-[#D9C266]">
            MANUMIT ME FOUNDATION
          </p>
          <h1 className="mt-2 text-3xl font-bold">Dashboard</h1>
        </div>
        
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#00A86B]/20 bg-black p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">{stat.label}</p>
             <span className="text-xl text-[#33BC85]">{stat.icon}</span>
            </div>
            <p className="mt-5 break-words text-2xl font-bold text-white">
              {stat.value}
            </p>
            <p className="mt-2 text-xs text-gray-500">{stat.note}</p>
          </div>
        ))}
      </section>

      <AdminCharts data={chartData} />

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Recent Members</h2>
              <p className="mt-1 text-xs text-gray-500">
                Latest registrations
              </p>
            </div>
            <Link
              href="/admin/members"
              className="text-sm text-[#D9C266] transition-colors hover:text-[#CFB53B] hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="space-y-4">
            {(recentMembersResult.data ?? []).map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {member.pseudonym || "Unnamed member"}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {member.email || "No email"}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-gray-500">
                  {dateLabel(member.created_at)}
                </span>
              </div>
            ))}

            {recentMembersResult.data?.length === 0 && (
              <p className="text-sm text-gray-500">No members found.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Recent Presale Orders</h2>
              <p className="mt-1 text-xs text-gray-500">
                Latest payment activity
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-sm text-[#D9C266] hover:underline"
            >
              View all →
            </Link>
          </div>

          <div className="space-y-4">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {order.wallet.slice(0, 8)}...{order.wallet.slice(-6)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {money(Number(order.cents))}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
                    order.status === "credited"
                      ? "bg-[#00A86B]/15 text-[#33BC85] border border-[#00A86B]/30"
                      : order.status === "needs_review"
                        ? "bg-amber-500/10 text-amber-400"
                        : "bg-white/10 text-gray-300"
                  }`}
                >
                  {order.status.replaceAll("_", " ")}
                </span>
              </div>
            ))}

            {recentOrders.length === 0 && (
              <p className="text-sm text-gray-500">No orders found.</p>
            )}
          </div>
        </div>
      </section>

    </div>
  );
}
