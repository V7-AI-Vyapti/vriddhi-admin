import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FullPageStatus } from "@/components/FullPageStatus";
import { ResourceManager } from "@/components/ResourceManager";
import { getModule, MODULES } from "@/lib/modules";

type ModulePageProps = {
  params: Promise<{ module: string }>;
};

export const instant = false;

export function generateStaticParams() {
  return MODULES.map((resource) => ({ module: resource.slug }));
}

export async function generateMetadata({ params }: ModulePageProps): Promise<Metadata> {
  const { module: slug } = await params;
  const resource = getModule(slug);
  return { title: resource?.label ?? "Module" };
}

export default function ModulePage({ params }: ModulePageProps) {
  return (
    <Suspense fallback={<FullPageStatus text="Loading module" />}>
      <ResolvedModule params={params} />
    </Suspense>
  );
}

async function ResolvedModule({ params }: ModulePageProps) {
  const { module: slug } = await params;
  const resource = getModule(slug);
  if (!resource) notFound();
  return <ResourceManager key={resource.key} moduleKey={resource.key} />;
}
