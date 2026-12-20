export const statusMeta = {
  pending: {
    label: "Pending",
    dot: "bg-warning",
    text: "text-warning",
    bg: "bg-warning/10 border-warning/20",
  },
  confirmed: {
    label: "Confirmed",
    dot: "bg-primary",
    text: "text-primary",
    bg: "bg-primary/10 border-primary/20",
  },
  processing: {
    label: "In progress",
    dot: "bg-sky-600",
    text: "text-sky-700 dark:text-sky-300",
    bg: "bg-sky-500/10 border-sky-500/20",
  },
  completed: {
    label: "Completed",
    dot: "bg-success",
    text: "text-success",
    bg: "bg-success/10 border-success/20",
  },
  canceled: {
    label: "Canceled",
    dot: "bg-destructive",
    text: "text-destructive",
    bg: "bg-destructive/10 border-destructive/20",
  },
};
