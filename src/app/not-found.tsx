import Link from "next/link";
import { EmptyState } from "@/components/States";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
      <EmptyState title="This corner doesn't exist" action={<Link href="/" className="btn-secondary">Back to rankings</Link>}>
        The page you were looking for isn't in the journal.
      </EmptyState>
    </div>
  );
}
