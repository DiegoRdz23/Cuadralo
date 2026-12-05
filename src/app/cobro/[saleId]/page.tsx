import { Suspense } from "react";
import { CobroLive } from "./cobro-live";

export const metadata = { title: "Cobro · Cuádralo" };

async function CobroForParams({ params }: { params: Promise<{ saleId: string }> }) {
  const { saleId } = await params;
  return <CobroLive saleId={saleId} />;
}

export default function CobroPage({ params }: PageProps<"/cobro/[saleId]">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<p className="py-24 text-center text-muted-foreground">Cargando cobro…</p>}>
        <CobroForParams params={params} />
      </Suspense>
    </main>
  );
}
