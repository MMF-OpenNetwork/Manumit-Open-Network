
export default function MaintenancePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#080D0B] px-6 text-center text-white">
      <div className="max-w-xl">
        <div className="text-6xl mb-6">🛠️</div>

        <p className="text-emerald-400 uppercase tracking-[0.25em] text-sm mb-4">
          Manumit Me Foundation
        </p>

        <h1 className="text-4xl md:text-5xl font-bold mb-6">
          We'll Be Back Soon!
        </h1>

        <p className="text-emerald-400 font-semibold mb-5">
          Website Under Maintenance
        </p>

        <p className="text-gray-300 leading-7">
          We're currently working on improving our website
          to serve you better.

          <br />

          Our team is working hard behind the scenes.
          Thank you for your patience and understanding.
        </p>

        <div className="mt-10 text-sm text-gray-500">
          © {new Date().getFullYear()} Manumit Me Foundation
        </div>
      </div>
    </main>
  );
}
