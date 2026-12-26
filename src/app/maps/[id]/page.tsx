import { SavedMapView } from "@/components/SavedMapView";

export default async function SavedMapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SavedMapView id={id} />;
}
