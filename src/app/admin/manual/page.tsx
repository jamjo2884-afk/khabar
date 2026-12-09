import PageHeader from "@/components/PageHeader";
import ManualForm from "./ManualForm";

export const dynamic = "force-dynamic";

export default function ManualPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="بازنویسی دستی"
        description="یک متن یا حداکثر ۱۰ لینک بدهید تا همه با هم خوانده شوند و یک خروجی واحد بگیرید."
      />
      <ManualForm />
    </div>
  );
}
