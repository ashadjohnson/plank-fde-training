import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-8">
      <h1 className="text-3xl font-semibold">WorkBot</h1>
      <p>Workflow automation for operations, finance and support teams.</p>
      <nav className="flex gap-4 underline">
        <Link href="/settings">Settings</Link>
        <Link href="/api/health">Health</Link>
      </nav>
    </main>
  );
}
