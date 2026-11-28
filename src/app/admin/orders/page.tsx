
import { assertAdmin } from "@/lib/adminAuth";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

function money(cents: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(cents) / 100);
}

function statusStyle(status: string) {
  switch (status) {
    case "credited":
      return "bg-emerald-500/10 text-emerald-400";
    case "needs_review":
      return "bg-amber-500/10 text-amber-400";
    case "processing":
      return "bg-blue-500/10 text-blue-400";
    case "pending":
      return "bg-white/10 text-gray-300";
    default:
      return "bg-red-500/10 text-red-400";
  }
}

export default async function AdminOrdersPage() {
  await assertAdmin();

  const { orders, total } = await db.orders.list(100, 0);

  const credited = orders.filter((order) => order.status === "credited").length;
  const pending = orders.filter((order) => order.status === "pending").length;
  const review = orders.filter(
    (order) => order.status === "needs_review"
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <header>
        <p className="text-xs font-semibold tracking-[0.25em] text-[#d6b45c]">
          MANUMIT OPEN NETWORK
        </p>
        <h1 className="mt-2 text-3xl font-bold">Presale Orders</h1>
        <p className="mt-2 text-sm text-gray-500">
          Review payment orders and their on-chain credit status.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total Orders", value: total, color: "text-white" },
          { label: "Credited (latest 100)", value: credited, color: "text-emerald-400" },
          { label: "Pending (latest 100)", value: pending, color: "text-gray-300" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-[#111111] p-5"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className={`mt-3 text-2xl font-bold ${item.color}`}>
              {item.value.toLocaleString()}
            </p>
          </div>
        ))}
      </section>

      {review > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
          {review} order(s) on this page need manual review. Check the payment
          provider before taking action.
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111111]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h2 className="font-semibold">Order History</h2>
            <p className="mt-1 text-xs text-gray-500">
              Showing {orders.length} of {total} orders
            </p>
          </div>
          <span className="text-xs text-gray-500">Newest first</span>
        </div>

        {orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No presale orders found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Wallet</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Transaction</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-t border-white/5 text-gray-300"
                  >
                    <td className="px-5 py-4 font-mono text-xs text-gray-400">
                      {order.id.slice(0, 8)}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs">
                      {order.wallet.slice(0, 8)}...{order.wallet.slice(-6)}
                    </td>
                    <td className="px-5 py-4 font-medium text-white">
                      {money(order.cents)}
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400">
                      {new Date(order.createdAt * 1000).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs capitalize ${statusStyle(order.status)}`}
                      >
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-gray-500">
                      {order.txHash
                        ? `${order.txHash.slice(0, 10)}...${order.txHash.slice(-6)}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
