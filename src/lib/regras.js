// =====================================================================
// Regras de triagem da aptidão laboral (sem React - só JavaScript puro).
// Fontes: Decreto Presidencial n.º 179/24 (arts. 27.º a 30.º, Anexo I
// Quadro 4 e Anexo II) e Fichas de Encaminhamento (GMST e SAÚDE 28).
// NOTA: é só uma triagem de apoio, não substitui o Médico do Trabalho.
// =====================================================================

// ---------- Listas fixas (vindas dos PDFs) ----------

// Quadro 4 do Anexo I - Actividades ou trabalhos de risco elevado
export const RISCOS_ELEVADOS = [
  "Obras de construção, escavação, túneis, quedas em altura ou soterramento",
  "Indústrias extractivas, minas ou petróleo",
  "Trabalho hiperbárico",
  "Produtos químicos perigosos (acidentes graves)",
  "Explosivos ou pirotecnia",
  "Indústria siderúrgica ou construção naval",
  "Correntes eléctricas de média ou alta tensão",
  "Gases comprimidos, liquefeitos ou dissolvidos",
  "Radiações ionizantes",
  "Agentes cancerígenos, mutagénicos ou tóxicos para a reprodução",
  "Agentes biológicos do grupo 3 ou 4",
  "Poeiras causadoras de doença profissional (sílica, ferro, alumínio, carvão...)",
];

// Ficha de Encaminhamento do Centro Médico SAÚDE 28
export const ESPECIALIDADES = [
  "Cardiologia", "Estomatologia", "Infecciologia", "Pneumo e Imunoalergia",
  "Urologia", "Psiquiatria/Psicologia", "Ginecologia", "Gastroenterologia",
  "Neurologia/Neuro-cirurgia", "Ortopedia", "Medicina Física e de Reabilitação",
  "Medicina Nuclear", "Oftalmologia",
];

// Texto usado no AAL: "efectuou exame médico <...>"
export const NOMES_MODALIDADE = {
  admissao: "de Admissão",
  periodico: "Periódico",
  retorno: "de Retorno ao Trabalho",
  mudanca: "de Mudança de Função",
  demissao: "de Demissão",
};

export const NOMES_ESTADO = {
  apto: "APTO(A) para exercer a função",
  restricoes: "APTO(A) COM RESTRIÇÕES",
  inapto: "INAPTO(A) para exercer a função",
  reavaliar: "INAPTO(A) ATÉ NOVA AVALIAÇÃO CLÍNICA",
  pendente: "PENDENTE POR FALTA DE REQUISITOS",
};

// Estado inicial do formulário (tudo em texto, como vem dos inputs)
export const FORM_VAZIO = {
  nome: "", nascimento: "", numEmpregado: "", empresa: "", funcao: "",
  sector: "industrial",
  modalidade: "admissao", dataUltimoExame: "",
  dataInicio: "", urgente: false,
  diasAusencia: "", motivoAusencia: "doenca",
  dataMudanca: "", riscoDiferente: false,
  dataFimContrato: "",
  riscos: [], doencaCronica: false,
  exameClinico: "nao", dataExame: "", complementares: "naoNecessarios", quaisComplementares: "",
  queixas: "", especialidades: [],
  parecer: "", recomendacoes: "", medico: "", oma: "",
};

// ---------- Pequenas funções de ajuda com datas ----------

// "2026-12-01" -> Date (meia-noite local) ou null se estiver vazio
export function lerData(texto) {
  return texto ? new Date(texto + "T00:00:00") : null;
}

export function hoje() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function somarDias(data, dias) {
  const d = new Date(data);
  d.setDate(d.getDate() + dias);
  return d;
}

// Soma dias úteis (salta sábados e domingos; feriados ignorados no mockup)
export function somarDiasUteis(data, dias) {
  const d = new Date(data);
  while (dias > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) dias--;
  }
  return d;
}

function somarMeses(data, meses) {
  const d = new Date(data);
  d.setMonth(d.getMonth() + meses);
  return d;
}

function diasEntre(a, b) {
  return Math.round((b - a) / 86400000);
}

export function formatar(d) {
  return d ? d.toLocaleDateString("pt-PT") : "___/___/___";
}

// Date -> "yyyy-mm-dd" para inputs de data.
// (Usa a data LOCAL; toISOString() daria o dia anterior em Angola, UTC+1.)
export function paraInput(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function calcularIdade(nasc) {
  if (!nasc) return null;
  const h = hoje();
  let idade = h.getFullYear() - nasc.getFullYear();
  const m = h.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && h.getDate() < nasc.getDate())) idade--;
  return idade;
}

// ---------- Converter o formulário (texto) em dados (datas/números) ----------

export function prepararDados(f) {
  const nascimento = lerData(f.nascimento);
  return {
    ...f,
    nome: f.nome.trim(),
    empresa: f.empresa.trim(),
    funcao: f.funcao.trim(),
    queixas: f.queixas.trim(),
    recomendacoes: f.recomendacoes.trim(),
    medico: f.medico.trim(),
    oma: f.oma.trim(),
    nascimento,
    idade: calcularIdade(nascimento),
    ultimoExame: lerData(f.dataUltimoExame),
    dataInicio: lerData(f.dataInicio),
    diasAusencia: f.diasAusencia === "" ? null : Number(f.diasAusencia),
    dataMudanca: lerData(f.dataMudanca),
    dataFimContrato: lerData(f.dataFimContrato),
    dataExame: lerData(f.dataExame),
    cronica: f.doencaCronica,
  };
}

// ---------- Regras do Decreto ----------

// Art. 28.º n.º 2 b), c), d): periodicidade do exame periódico (em meses)
export function periodicidadeMeses(idade, temRisco) {
  if (temRisco) return 12;                       // risco / doença crónica: anual
  if (idade !== null && idade < 18) return 12;   // menores: anual
  if (idade !== null && idade > 45) return 12;   // > 45 anos: anual
  return 24;                                     // 18 a 45 anos: de 2 em 2 anos
}

// Avalia os dados e devolve:
//   estado        - apto / restricoes / inapto / reavaliar / pendente
//   falta[]       - o que está em falta (impede a impressão do AAL)
//   avisos[]      - recomendações que NÃO impedem a impressão
//   passos[]      - o que fazer depois de imprimir o AAL
//   ok[]          - o que já está em ordem
//   podeImprimir  - true só se o trabalhador está apto e não falta nada
//   motivoBloqueio, validade, encaminhar, meses
export function avaliar(d) {
  const falta = [];      // coisas que faltam / estão mal
  const bloqueios = [];  // as que impedem qualquer parecer (estado "pendente")
  const avisos = [];     // recomendações (não bloqueiam)
  const ok = [];         // coisas que estão em ordem
  const h = hoje();
  const temRisco = d.riscos.length > 0 || d.cronica;
  const meses = periodicidadeMeses(d.idade, temRisco);
  const exameFeito = d.exameClinico === "sim";

  // Junta à lista "O que falta" e marca como bloqueio
  const bloquear = (texto) => { falta.push(texto); bloqueios.push(texto); };

  // --- Identificação básica ---
  if (!d.nome) bloquear("Preencher o nome do trabalhador.");
  if (d.idade === null) bloquear("Preencher a data de nascimento (necessária para a periodicidade).");
  if (!d.empresa || !d.funcao) bloquear("Preencher empresa e função.");

  // --- Regras por modalidade (art. 28.º) ---
  if (d.modalidade === "admissao") {
    if (!d.dataInicio) {
      bloquear("Indicar a data de início do trabalho.");
    } else {
      // Exame antes do início, ou até 15 dias úteis depois se for urgente
      const limite = d.urgente ? somarDiasUteis(d.dataInicio, 15) : d.dataInicio;
      if (!exameFeito) {
        bloquear(`Exame médico de admissão em falta — deve ser feito até ${formatar(limite)}` +
          (d.urgente ? " (urgência: 15 dias úteis após contratação)." : " (antes do início do trabalho)."));
      } else if (d.dataExame && d.dataExame > limite) {
        bloquear(`Exame de admissão feito fora do prazo (limite era ${formatar(limite)}).`);
      } else {
        ok.push("Exame de admissão dentro do prazo.");
      }
    }
  }

  if (d.modalidade === "periodico") {
    const ref = d.dataExame || d.ultimoExame;
    if (!ref) {
      bloquear("Sem data de exame anterior — não é possível verificar o prazo do exame periódico.");
    } else if (!exameFeito) {
      const proximo = somarMeses(ref, meses);
      const periodo = meses === 12 ? "anual" : "de 2 em 2 anos";
      if (proximo < h) {
        bloquear(`Exame periódico FORA DE PRAZO (devia ter sido feito até ${formatar(proximo)}; periodicidade ${periodo}).`);
      } else {
        ok.push(`Exame periódico ainda dentro do prazo (próximo até ${formatar(proximo)}; periodicidade ${periodo}).`);
        bloquear("Exame clínico deste período ainda não realizado — sem ele não há parecer nem AAL.");
      }
    }
  }

  if (d.modalidade === "retorno") {
    if (d.diasAusencia === null) {
      bloquear("Indicar quantos dias o trabalhador esteve ausente.");
    } else if (d.diasAusencia >= 30) {
      if (!exameFeito)
        bloquear(`Ausência de ${d.diasAusencia} dias (≥ 30) — exame de retorno OBRIGATÓRIO no 1.º dia útil do regresso.`);
      else ok.push("Exame de retorno realizado (ausência ≥ 30 dias).");
    } else {
      ok.push(`Ausência de ${d.diasAusencia} dias (< 30) — exame de retorno não é obrigatório pelo art. 28.º e).`);
    }
  }

  if (d.modalidade === "mudanca") {
    if (!d.riscoDiferente) {
      ok.push("A nova função não tem risco diferente — exame de mudança de função pode não ser exigido.");
    } else if (!exameFeito) {
      bloquear("Exame de mudança de função em falta — deve ser feito ANTES da mudança" +
        (d.dataMudanca ? ` (${formatar(d.dataMudanca)}).` : "."));
    } else if (d.dataMudanca && d.dataExame && d.dataExame > d.dataMudanca) {
      bloquear("Exame de mudança de função feito depois da mudança (devia ser antes).");
    } else {
      ok.push("Exame de mudança de função realizado.");
    }
  }

  if (d.modalidade === "demissao") {
    // Só obrigatório se o último exame tiver mais de 135 dias (menores / > 45) ou 90 dias (18-45)
    const limiteDias = d.idade !== null && (d.idade < 18 || d.idade > 45) ? 135 : 90;
    if (!d.dataFimContrato) {
      bloquear("Indicar a data do fim do contrato.");
    } else if (d.ultimoExame && diasEntre(d.ultimoExame, d.dataFimContrato) <= limiteDias) {
      ok.push(`Último exame tem menos de ${limiteDias} dias — exame de demissão não obrigatório.`);
    } else if (!exameFeito) {
      bloquear(`Exame de demissão em falta — fazer até ${formatar(somarDiasUteis(d.dataFimContrato, 10))} (10 dias úteis após o fim do contrato).`);
    } else {
      ok.push("Exame de demissão realizado.");
    }
  }

  // --- Exame clínico em geral ---
  if (exameFeito && !d.dataExame) bloquear("Indicar a data do exame clínico realizado.");

  // --- Riscos elevados ---
  if (temRisco) {
    ok.push("Risco elevado / doença crónica identificado → exames periódicos ANUAIS (art. 28.º d)).");
    if (d.complementares === "naoNecessarios")
      avisos.push("Actividade de risco elevado: avaliar necessidade de exames complementares (critério do Médico do Trabalho).");
  }

  // --- Exames complementares ---
  if (d.complementares === "pendentes")
    bloquear("Exames complementares pedidos mas ainda sem resultado" +
      (d.quaisComplementares ? `: ${d.quaisComplementares}.` : "."));
  if (d.complementares === "normais") ok.push("Exames complementares realizados, sem alterações.");
  if (d.complementares === "alterados")
    falta.push("Exames complementares COM ALTERAÇÕES — necessária reavaliação clínica.");

  // --- Encaminhamento (Fichas GMST / SAÚDE 28) ---
  const encaminhar = d.especialidades.length > 0;
  if (encaminhar)
    falta.push("Encaminhar para consulta de: " + d.especialidades.join(", ") + " (emitir Ficha de Encaminhamento).");
  else if (d.queixas)
    avisos.push("Há queixas registadas — o médico deve decidir se é preciso encaminhar para especialidade.");

  // --- Decidir o estado ---
  let estado;
  if (bloqueios.length > 0) {
    estado = "pendente";
  } else if (d.parecer === "inapto") {
    estado = "inapto";
  } else if (encaminhar || d.complementares === "alterados" || d.parecer === "reavaliar") {
    estado = "reavaliar";
    if (d.parecer === "apto" || d.parecer === "restricoes")
      falta.push("Atenção: o parecer indicado é 'apto' mas há alterações/encaminhamento — confirmar com o médico.");
  } else if (d.parecer === "apto" || d.parecer === "restricoes") {
    estado = d.parecer;
    if (d.parecer === "restricoes" && !d.recomendacoes)
      falta.push("Descrever as restrições / recomendações à entidade patronal.");
  } else {
    estado = "pendente";
    falta.push("Falta o parecer do Médico do Trabalho.");
  }

  // --- Dados do médico (obrigatórios no AAL - Anexo II) ---
  if (estado !== "pendente" && (!d.medico || !d.oma))
    falta.push("Identificar o Médico do Trabalho e o n.º OMA (obrigatório no AAL).");

  // --- Impressão do AAL: só para trabalhador APTO e sem nada em falta ---
  const apto = estado === "apto" || estado === "restricoes";
  const podeImprimir = apto && falta.length === 0;
  let motivoBloqueio = null;
  if (!apto) motivoBloqueio = "o trabalhador não está apto";
  else if (!podeImprimir) motivoBloqueio = `há ${falta.length} ${falta.length === 1 ? "item" : "itens"} em falta`;

  const validade = apto ? somarMeses(d.dataExame || h, meses) : null;

  // --- Depois de imprimir: AAL (art. 30.º) e Ficha Clínica (art. 29.º) ---
  const passos = podeImprimir
    ? [
        "Emitir o Atestado de Aptidão Laboral (AAL) em DUPLICADO: 1.ª via para os RH, 2.ª via ao trabalhador (com protocolo).",
        "Submeter o AAL à entidade competente para HOMOLOGAÇÃO (art. 30.º n.º 3).",
        "Anotar as observações na Ficha Clínica (guardar pelo menos 20 anos; sem raça/nacionalidade/etnia).",
      ]
    : [];

  return { estado, falta, avisos, passos, ok, podeImprimir, motivoBloqueio, validade, encaminhar, meses };
}

// ---------- Exemplos de preenchimento rápido ----------
// As datas são calculadas a partir de hoje, para os exemplos nunca ficarem "velhos".

export function exemplo(n) {
  const h = hoje();
  const anosAtras = (a) => paraInput(somarDias(h, -Math.round(a * 365.25)));
  const diasAtras = (x) => paraInput(somarDias(h, -x));

  if (n === 1) {
    // Periódico, 30 anos, tudo em ordem, parecer Apto
    return {
      ...FORM_VAZIO,
      nome: "Maria João Domingos", nascimento: anosAtras(30), numEmpregado: "412",
      empresa: "Kwanza Logística, Lda.", funcao: "Assistente Administrativa", sector: "comercio",
      modalidade: "periodico", dataUltimoExame: diasAtras(700),
      exameClinico: "sim", dataExame: diasAtras(2),
      complementares: "normais", quaisComplementares: "Rastreio da visão, análises de rotina",
      parecer: "apto", medico: "Dr. António Kiala", oma: "1234",
    };
  }

  if (n === 2) {
    // Admissão, 50 anos, minas, ainda sem exame e complementares pendentes
    return {
      ...FORM_VAZIO,
      nome: "Paulo Manuel Sebastião", nascimento: anosAtras(50), numEmpregado: "961",
      empresa: "Mineira do Leste, S.A.", funcao: "Mecânico Auto de Pesados", sector: "industrial",
      modalidade: "admissao", dataInicio: paraInput(somarDias(h, 7)),
      riscos: [RISCOS_ELEVADOS[1], RISCOS_ELEVADOS[11]],
      exameClinico: "nao", complementares: "pendentes",
      quaisComplementares: "Audiometria, espirometria, RX tórax",
    };
  }

  // n === 3: Retorno após 40 dias de ausência por acidente, com queixas
  return {
    ...FORM_VAZIO,
    nome: "Joaquim Lukeny Cassule", nascimento: anosAtras(38), numEmpregado: "205",
    empresa: "Global Construções, Lda.", funcao: "Operador de Grua", sector: "industrial",
    modalidade: "retorno", dataUltimoExame: diasAtras(300),
    diasAusencia: "40", motivoAusencia: "acidente",
    riscos: [RISCOS_ELEVADOS[0]],
    exameClinico: "sim", dataExame: diasAtras(0),
    complementares: "alterados", quaisComplementares: "RX coluna lombar",
    queixas: "Dor lombar persistente ao levantar pesos; formigueiro na perna esquerda; visão turva ao fim do dia.",
    especialidades: ["Ortopedia", "Medicina Física e de Reabilitação", "Oftalmologia"],
    medico: "Dra. Isabel Ngola", oma: "5678",
  };
}
