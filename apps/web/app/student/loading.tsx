import { PageSkeleton } from "@/components/page-skeleton";

// instant clay skeleton while the next student page loads, no layout shift
export default function StudentLoading() {
  return <PageSkeleton />;
}
