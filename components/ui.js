// Peças pequenas de interface, reutilizadas em todos os ecrãs.
import { NOMES_SITUACAO } from "@/lib/dados";

const COR_SITUACAO = { valido: "verde", aVencer: "amarelo", vencido: "vermelho", semAAL: "", reavaliar: "laranja", inapto: "vermelho" };

export function Etiqueta({ cor = "", children }) {
  return <span className={"etiqueta " + cor}>{children}</span>;
}

export function EtiquetaSituacao({ s }) {
  return <Etiqueta cor={COR_SITUACAO[s.codigo]}>{s.texto || NOMES_SITUACAO[s.codigo]}</Etiqueta>;
}

export function Contador({ cor = "", children }) {
  return <span className={"contador " + cor}>{children}</span>;
}

// Escolha única: opcoes = [[valor, texto], ...]
export function Segmentado({ opcoes, valor, onChange, cheio, desactivado, rotulo }) {
  return (
    <div className={"seg" + (cheio ? " cheio" : "")} role="group" aria-label={rotulo}>
      {opcoes.map(([v, t]) => (
        <button key={v} type="button" aria-pressed={v === valor} disabled={desactivado} onClick={() => onChange(v)}>
          {t}
        </button>
      ))}
    </div>
  );
}

// Escolha múltipla em "chips"
export function Chips({ opcoes, valores, onToggle, rotulo }) {
  return (
    <div className="chips" role="group" aria-label={rotulo}>
      {opcoes.map((o) => {
        const on = valores.includes(o);
        return (
          <button key={o} type="button" className="chip" aria-pressed={on} onClick={() => onToggle(o)}>
            {on && "✓ "}{o}
          </button>
        );
      })}
    </div>
  );
}

export function Campo({ rotulo, children, className = "" }) {
  return (
    <label className={"campo " + className}>
      <span>{rotulo}</span>
      {children}
    </label>
  );
}

const ICONES = {
  info: <><circle cx="12" cy="12" r="9.5" /><path d="M12 11v6M12 7.5v.5" strokeWidth="2.4" strokeLinecap="round" /></>,
  aviso: <><path d="M12 3 2 20h20L12 3Z" strokeLinejoin="round" /><path d="M12 10v4M12 17v.5" strokeWidth="2.4" strokeLinecap="round" /></>,
  bloqueio: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
};

export function Icone({ nome, tamanho = 16 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      {ICONES[nome]}
    </svg>
  );
}

// tipo: "" (info) | aviso | bloqueio | laranja | verde
export function Nota({ tipo = "", children }) {
  const icone = tipo === "bloqueio" ? "bloqueio" : tipo === "aviso" || tipo === "laranja" ? "aviso" : "info";
  return (
    <div className={"nota " + tipo}>
      <Icone nome={icone} />
      <span>{children}</span>
    </div>
  );
}

export function Modal({ titulo, sub, largo, onFechar, children, accoes }) {
  return (
    <div className="fundo-modal" onClick={(e) => e.target === e.currentTarget && onFechar()}>
      <div className={"modal" + (largo ? " largo" : "")} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-topo">
          <div>
            <h2>{titulo}</h2>
            {sub && <small>{sub}</small>}
          </div>
          <button type="button" className="fechar" onClick={onFechar} aria-label="Fechar">✕</button>
        </div>
        {children}
        {accoes && <div className="modal-accoes">{accoes}</div>}
      </div>
    </div>
  );
}
