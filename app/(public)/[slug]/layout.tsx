import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { professionals } from "@/db/schema";

export default async function VerticalLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { slug: string };
}) {
  const [pro] = await db
    .select()
    .from(professionals)
    .where(eq(professionals.slug, params.slug))
    .limit(1);

  if (!pro) notFound();

  // El data-theme dispara la paleta del vertical (ver globals.css).
  return (
    <div data-theme={pro.vertical} className="min-h-screen bg-bg">
      {children}
    </div>
  );
}
