import PageHeader from "@/components/PageHeader";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="تنظیمات هوش مصنوعی"
        description="ارائه‌دهنده، مدل و کلید API را اینجا تعیین کنید. کلید هرگز به صفحه برگردانده نمی‌شود."
      />
      <SettingsForm />
    </div>
  );
}
