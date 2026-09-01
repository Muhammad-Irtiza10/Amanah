import DecisionFeed from "@/components/DecisionFeed";

export default function DecisionsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-1 text-2xl font-semibold text-neutral-100">Live decisions</h1>
      <p className="mb-6 text-sm text-neutral-500">Real-time feed of transaction decisions</p>
      <DecisionFeed />
    </main>
  );
}
