import { redirect } from 'next/navigation';

export default async function LorryHirePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/api/admin/lorry-hire/${id}/pdf`);
}
