"use client";
// Barra de navegação com pesquisa rápida de trabalhadores
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useArmazem } from "@/lib/armazem";

const LIGACOES = [["/", "Início"], ["/trabalhadores", "Trabalhadores"], ["/documentos", "Documentos"]];

export default function Barra() {
  const caminho = usePathname();
  const { trabalhadores } = useArmazem();
  const [q, setQ] = useState("");
  const termo = q.trim().toLowerCase();
  const encontrados = termo
    ? trabalhadores.filter((t) => t.nome.toLowerCase().includes(termo) || t.numEmpregado === termo).slice(0, 6)
    : [];

  const activo = (href) => (href === "/" ? caminho === "/" : caminho.startsWith(href));

  return (
    <header className="barra">
      <Link href="/" className="marca">
        <span className="logo">AL</span> Aptidão Laboral
      </Link>
      <nav className="nav">
        {LIGACOES.map(([href, texto]) => (
          <Link key={href} href={href} aria-current={activo(href) ? "page" : undefined}>{texto}</Link>
        ))}
      </nav>
      <div className="pesquisa">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" strokeLinecap="round" />
        </svg>
        <input type="search" placeholder="Pesquisar trabalhador ou n.º" aria-label="Pesquisar trabalhador"
          value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQ("")} />
        {termo && (
          <ul>
            {encontrados.length === 0 && <li className="vazio">Nenhum trabalhador</li>}
            {encontrados.map((t) => (
              <li key={t.id}>
                <Link href={`/trabalhadores/${t.id}`} onClick={() => setQ("")}>
                  {t.nome}<small>N.º {t.numEmpregado} · {t.empresa}</small>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Link href="/verificacao" className="botao primario">Nova verificação</Link>
    </header>
  );
}
