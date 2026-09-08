import Link from "next/link";
import { notFound } from "next/navigation";
import TransactionDetail from "@/components/TransactionDetail";
import { fetchTransaction } from "@/lib/api";

export default async function TransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let transaction;
  try {
    transaction = await fetchTransaction(id);
  } catch {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Navigation Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/decisions"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-neutral-400 transition-colors hover:text-neutral-200 focus-visible:rounded"
        >
          <span>←</span>
          <span>Live Decisions</span>
        </Link>
      </div>

      {/* Forensic Dossier */}
      <TransactionDetail transaction={transaction} />
    </main>
  );
}
