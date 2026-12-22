import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ServicePackages } from "@/components/admin/ServicePackages";
import { IndividualCare } from "@/components/admin/IndividualCare";
import { PageHeader } from "@/components/admin/PageHeader";
import { useLang } from "@/components/admin/LanguageProvider";
import { uiText } from "@/lib/service-categories";

interface RoutineCategoryDetailProps {
  title: string;
  description: string;
  onBack: () => void;
}

export function RoutineCategoryDetail({ title, description, onBack }: RoutineCategoryDetailProps) {
  const { lang } = useLang();
  const [sub, setSub] = useState("packages");

  return (
    <>
      <Button variant="ghost" className="-ml-4 text-muted-foreground" onClick={onBack}>
        <ArrowLeft />
        {uiText(lang, "Xidmətlər", "Services", "Услуги")}
      </Button>

      <PageHeader title={title} lead={description} />

      <Tabs value={sub} onValueChange={setSub} className="w-full">
        <TabsList className="max-w-full">
          <TabsTrigger value="packages">
            {uiText(lang, "Paketlər", "Packages", "Пакеты")}
          </TabsTrigger>
          <TabsTrigger value="individual">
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
