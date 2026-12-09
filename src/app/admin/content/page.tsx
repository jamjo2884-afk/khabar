import PageHeader from "@/components/PageHeader";
import ContentManager from "./ContentManager";

export const dynamic = "force-dynamic";

export default function ContentPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="راهنمای سبک و قالب"
        description="راهنمای فعال و قالب اول در پرامپت بازنویسی استفاده می‌شوند."
      />
      <ContentManager />
    </div>
  );
}
