import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ServicePackages } from "@/components/admin/ServicePackages";
import { IndividualCare } from "@/components/admin/IndividualCare";
import { useLang } from "@/components/admin/LanguageProvider";
import { uiText } from "@/lib/service-categories";

export function RoutineCategoryDetail({ category, az, title, description, onBack }) {
  const { lang } = useLang();
  const [sub, setSub] = useState("packages");

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {uiText(lang, "Xidmətlər", "Services", "Услуги")}
      </button>

      <header className="space-y-2">
        <h1 className="text-[22px] font-extrabold tracking-tight sm:text-[28px]">
          {title ?? (az ? category.az : category.en)}
        </h1>
        <p className="max-w-[640px] text-[13px] leading-relaxed text-muted-foreground">
          {description ?? (az ? category.descAz : category.descEn)}
        </p>
      </header>

      <Tabs value={sub} onValueChange={setSub} className="w-full">
        <TabsList className="h-11 w-full max-w-[560px] rounded-xl p-1">
          <TabsTrigger value="packages" className="flex-1 rounded-lg text-[13px]">
            {uiText(lang, "Paketlər", "Packages", "Пакеты")}
          </TabsTrigger>
          <TabsTrigger value="individual" className="flex-1 rounded-lg text-[13px]">
            {uiText(
              lang,
              "Fərdi dövri qulluq xidmətləri",
              "Individual services",
              "Индивидуальные услуги",
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="packages" className="mt-6">
          <ServicePackages />
        </TabsContent>
        <TabsContent value="individual" className="mt-6">
          <IndividualCare />
        </TabsContent>
      </Tabs>
    </>
  );
}
