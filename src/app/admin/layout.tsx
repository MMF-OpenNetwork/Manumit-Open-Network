
import Link from "next/link";

const navItems = [
  { href: "/admin", label: "Overview", icon: "▦" },
  { href: "/admin/members", label: "Members", icon: "♙" },
  { href: "/admin/orders", label: "Presale Orders", icon: "◇" },
  { href: "/studio", label: "Manage Projects", icon: "▤" },
  { href: "/admin/social-media", label: "Social Media Settings", icon: "◎" },
];
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#000000] text-white md:flex">
      <aside className="w-full border-b border-white/10 bg-[#064E3B] p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      
        <Link href="/admin" className="flex items-center">
        <img
    src="/logos/foundation-logo.png"
    alt="Manumit Open Network"
    className="h-28 w-auto object-contain"
        />
        </Link>

        <nav className="mt-7 flex gap-2 overflow-x-auto md:flex-col">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex shrink-0 items-center gap-3 rounded-lg px-4 py-3 text-sm text-gray-300 transition hover:bg-white/5 hover:text-[#e4c46d]"
            >
              <span className="text-lg text-[#d6b45c]">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-8 hidden rounded-xl border border-white/10 bg-black/30 p-4 md:block">
          <p className="text-xs text-gray-500">ACCESS LEVEL</p>
          <p className="mt-1 text-sm font-semibold text-[#d6b45c]">
            Super Administrator
          </p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-9">
        {children}
      </main>
    </div>
  );
}
