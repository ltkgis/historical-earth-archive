import { StoryMapView } from "@/components/StoryMapView";

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StoryMapView slug={slug} />;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `StoryMap · ${slug} · Historical Earth Archive` };
}
