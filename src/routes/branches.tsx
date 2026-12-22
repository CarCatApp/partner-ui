import { createFileRoute } from "@tanstack/react-router";
import { BranchPicker } from "@/components/admin/BranchPicker";

export const Route = createFileRoute("/branches")({
  head: () => ({
    meta: [
      { title: "Şöbə seçin — CarCat" },
      { name: "description", content: "Davam etmək üçün şöbə seçin." },
    ],
  }),
  component: BranchPicker,
});
