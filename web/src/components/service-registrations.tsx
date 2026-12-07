import { serviceRegistrations } from "@/lib/service-registrations";

export function ServiceRegistrations({ className }: { className?: string }) {
  if (serviceRegistrations.length === 0) return null;

  return (
    <section className={className} aria-label="掲載・認定">
      <h2 className="text-sm font-bold">掲載・認定</h2>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {serviceRegistrations.map(({ registry, number, url }) => (
          <li key={url}>
            <a href={url} className="inline-flex min-h-11 items-center underline underline-offset-4">
              {registry}・登録番号 {number}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
