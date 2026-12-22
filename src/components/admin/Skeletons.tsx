import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ComponentProps, ReactNode } from "react";

interface SkeletonProps {
  /** Read out by screen readers. */
  label: string;
}

interface LoadingProps {
  label: string;
  className?: string;
  children: ReactNode;
}

/** Grey placeholders in the shape of the content to come. Screen readers get the label instead. */
function Loading({ label, className, children }: LoadingProps) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const times = (count: number, render: (index: number) => ReactNode) =>
  Array.from({ length: count }, (_, i) => render(i));

const Card = (props: ComponentProps<"div">) => (
  <div {...props} className={cn("glass rounded-2xl", props.className)} />
);

export function BookingListSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="space-y-6">
      {times(2, (day) => (
        <Card key={day}>
          <div className="flex h-14 items-center gap-2.5 px-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
          {times(3, (row) => (
            <div key={row} className="flex items-start gap-5 border-t px-5 py-4">
              <Skeleton className="h-5 w-11" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/5" />
                <Skeleton className="h-6 w-24" />
              </div>
              <Skeleton className="hidden h-5 flex-1 sm:block" />
              <Skeleton className="hidden h-5 flex-1 sm:block" />
              <Skeleton className="size-8 rounded-full" />
            </div>
          ))}
        </Card>
      ))}
    </Loading>
  );
}

export function BookingDetailsSkeleton() {
  return (
    <Card aria-hidden="true" className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
      </div>
      {times(3, (i) => (
        <div key={i} className="space-y-3 border-t pt-5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-5" />
          <Skeleton className="h-5 w-4/5" />
        </div>
      ))}
    </Card>
  );
}

export function SlotRowsSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label}>
      {times(6, (i) => (
        <div key={i} className="flex h-14 items-center gap-5 border-t px-3">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="hidden h-2 w-40 sm:block" />
          <Skeleton className="ml-auto h-10 w-36 rounded-full" />
          <Skeleton className="h-6 w-11 rounded-full" />
        </div>
      ))}
    </Loading>
  );
}

/** Services and their price or package columns. */
export function PriceTableSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="glass rounded-2xl p-4 sm:p-6">
      <div className="flex gap-4 pb-4">
        <Skeleton className="h-28 flex-[2] bg-transparent" />
        {times(3, (i) => (
          <Skeleton key={i} className="h-28 flex-1 rounded-xl" />
        ))}
      </div>
      {times(7, (row) => (
        <div key={row} className="flex items-center gap-4 border-t py-3">
          <div className="flex-[2]">
            <Skeleton className="h-5 w-3/5" />
          </div>
          {times(3, (i) => (
            <div key={i} className="flex-1">
              <Skeleton className="mx-auto h-7 w-4/5 max-w-28" />
            </div>
          ))}
        </div>
      ))}
    </Loading>
  );
}

export function ServiceCategoriesSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="grid gap-5 sm:grid-cols-2">
      {times(2, (i) => (
        <Card key={i} className="flex gap-4 p-6 sm:min-h-[172px]">
          <Skeleton className="size-14 rounded-lg" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </Card>
      ))}
    </Loading>
  );
}

export function FeedbackSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="space-y-3">
      {times(3, (i) => (
        <Card key={i} className="space-y-3 p-5 sm:p-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-3/4" />
        </Card>
      ))}
    </Loading>
  );
}

export function BranchesSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="space-y-3">
      {times(3, (i) => (
        <Card key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        </Card>
      ))}
    </Loading>
  );
}

export function VisitsSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="space-y-2">
      {times(3, (i) => (
        <div key={i} className="grid grid-cols-2 gap-3 rounded-xl border bg-card p-3">
          {times(4, (field) => (
            <Skeleton key={field} className="h-8 w-4/5" />
          ))}
          <Skeleton className="col-span-2 h-4" />
        </div>
      ))}
    </Loading>
  );
}

export function ConversationsSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label}>
      {times(6, (i) => (
        <div key={i} className="flex items-start gap-2.5 border-b border-border/70 px-3 py-2.5">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </Loading>
  );
}

const BUBBLES = ["w-2/5", "ml-auto w-1/2", "w-3/5", "ml-auto w-1/3"];

export function MessagesSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="space-y-3">
      {BUBBLES.map((width) => (
        <Skeleton key={width} className={cn("h-10 rounded-2xl", width)} />
      ))}
    </Loading>
  );
}

/** Free times offered to the customer in a chat. */
export function TimesSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="flex gap-1.5">
      {times(5, (i) => (
        <Skeleton key={i} className="h-7 w-14" />
      ))}
    </Loading>
  );
}

export function CompleteFormSkeleton({ label }: SkeletonProps) {
  return (
    <Loading label={label} className="space-y-5">
      <div className="grid gap-4 rounded-2xl border p-4 sm:grid-cols-2">
        {times(2, (i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10" />
          </div>
        ))}
      </div>
      <Skeleton className="h-4 w-40" />
      {times(2, (i) => (
        <Skeleton key={i} className="h-24 rounded-2xl" />
      ))}
    </Loading>
  );
}
