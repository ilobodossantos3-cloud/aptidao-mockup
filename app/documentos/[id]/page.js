import Documento from "@/components/Documento";

export default async function Pagina({ params }) {
  const { id } = await params;
  return <Documento id={id} />;
}
