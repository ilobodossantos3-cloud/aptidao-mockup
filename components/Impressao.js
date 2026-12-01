"use client";
// Área só de impressão, posta directamente no <body>: ao imprimir, o resto da página
// desaparece (não deixa folhas em branco) e cada filho começa numa folha nova.
import { createPortal } from "react-dom";

export default function Impressao({ children }) {
  return createPortal(<div className="area-impressao">{children}</div>, document.body);
}
