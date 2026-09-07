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
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/decisions" className="mb-6 inline-block text-sm text-neutral-500 hover:text-neutral-300">
        ← back to feed
      </Link>
      <TransactionDetail transaction={transaction} />
    </main>
  );
}
