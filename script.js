// =====================================================================
// Mockup - Verificação de Aptidão Laboral
// Regras tiradas do Decreto Presidencial n.º 179/24 (arts. 27.º a 30.º,
// Anexo I Quadro 4 e Anexo II) e das Fichas de Encaminhamento
// (GMST e Centro Médico SAÚDE 28).
// NOTA: é só uma triagem de apoio, não substitui o Médico do Trabalho.
// =====================================================================

// ---------- Listas fixas (vindas dos PDFs) ----------

// Quadro 4 do Anexo I - Actividades ou trabalhos de risco elevado
const RISCOS_ELEVADOS = [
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
  "Poeiras causadoras de doença profissional (sílica, ferro, alumínio, carvão...)"
];

// Ficha de Encaminhamento do Centro Médico SAÚDE 28
const ESPECIALIDADES = [
  "Cardiologia", "Estomatologia", "Infecciologia", "Pneumo e Imunoalergia",
  "Urologia", "Psiquiatria/Psicologia", "Ginecologia", "Gastroenterologia",
  "Neurologia/Neuro-cirurgia", "Ortopedia", "Medicina Física e de Reabilitação",
  "Medicina Nuclear", "Oftalmologia"
];

const NOMES_MODALIDADE = {
  admissao: "de Admissão", periodico: "Periódico", retorno: "de Retorno ao Trabalho",
  mudanca: "de Mudança de Função", demissao: "de Demissão"
};

const NOMES_ESTADO = {
  apto: "APTO(A) para exercer a função",
  restricoes: "APTO(A) COM RESTRIÇÕES",
  inapto: "INAPTO(A) para exercer a função",
  reavaliar: "INAPTO(A) ATÉ NOVA AVALIAÇÃO CLÍNICA",
  pendente: "PENDENTE POR FALTA DE REQUISITOS"
};

// ---------- Pequenas funções de ajuda ----------

const $ = (id) => document.getElementById(id);

// Lê uma data do input (ou null se estiver vazio)
function lerData(id) {
  const v = $(id).value;
  return v ? new Date(v + "T00:00:00") : null;
}

function hoje() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function somarDias(data, dias) {
  const d = new Date(data);
  d.setDate(d.getDate() + dias);
  return d;
}

// Soma dias úteis (salta sábados e domingos; feriados ignorados no mockup)
function somarDiasUteis(data, dias) {
  const d = new Date(data);
  while (dias > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) dias--;
  }
  return d;
}

function diasEntre(a, b) {
  return Math.round((b - a) / 86400000);
}

function formatar(d) {
  return d ? d.toLocaleDateString("pt-PT") : "___/___/___";
}

// Formato yyyy-mm-dd para preencher inputs de data
function paraInput(d) {
  return d.toISOString().slice(0, 10);
}

function calcularIdade(nasc) {
  if (!nasc) return null;
  const h = hoje();
  let idade = h.getFullYear() - nasc.getFullYear();
  const m = h.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && h.getDate() < nasc.getDate())) idade--;
  return idade;
}

function marcados(containerId) {
  return [...document.querySelectorAll("#" + containerId + " input:checked")].map(c => c.value);
}

// ---------- Construir checkboxes e mostrar campos extra ----------

function criarCheckboxes(containerId, lista) {
  $(containerId).innerHTML = lista
    .map(t => `<label><input type="checkbox" value="${t}"> ${t}</label>`)
    .join("");
}

function mostrarCamposDaModalidade() {
  const mod = $("modalidade").value;
  document.querySelectorAll(".extra").forEach(div => {
    div.classList.toggle("visivel", div.dataset.para === mod);
  });
}

// ---------- Regras do Decreto ----------

// Art. 28.º n.º 2 b), c), d): periodicidade do exame periódico (em meses)
function periodicidadeMeses(idade, temRisco) {
  if (temRisco) return 12;                 // risco / doença crónica: anual
  if (idade !== null && idade < 18) return 12;  // menores: anual
  if (idade !== null && idade > 45) return 12;  // > 45 anos: anual
  return 24;                               // 18 a 45 anos: bianual
}

// Avalia os dados e devolve { estado, falta[], ok[], validade, encaminhar }
function avaliar(d) {
  const falta = [];   // coisas que faltam / estão mal
  const ok = [];      // coisas que estão em ordem
  const h = hoje();
  const temRisco = d.riscos.length > 0 || d.cronica;
  const meses = periodicidadeMeses(d.idade, temRisco);

  // --- Identificação básica ---
  if (!d.nome) falta.push("Preencher o nome do trabalhador.");
  if (d.idade === null) falta.push("Preencher a data de nascimento (necessária para a periodicidade).");
  if (!d.empresa || !d.funcao) falta.push("Preencher empresa e função.");

  // --- Regras por modalidade (art. 28.º) ---
  if (d.modalidade === "admissao") {
    if (d.dataInicio) {
      // Exame antes do início, ou até 15 dias úteis depois se for urgente
      const limite = d.urgente ? somarDiasUteis(d.dataInicio, 15) : d.dataInicio;
      if (d.exameClinico !== "sim") {
        falta.push(`Exame médico de admissão em falta — deve ser feito até ${formatar(limite)}` +
          (d.urgente ? " (urgência: 15 dias úteis após contratação)." : " (antes do início do trabalho)."));
      } else if (d.dataExame && d.dataExame > limite) {
        falta.push(`Exame de admissão feito fora do prazo (limite era ${formatar(limite)}).`);
      } else {
        ok.push("Exame de admissão dentro do prazo.");
      }
    } else {
      falta.push("Indicar a data de início do trabalho.");
    }
  }

  if (d.modalidade === "periodico") {
    const ref = d.dataExame || d.ultimoExame;
    if (!ref) {
      falta.push("Sem data de exame anterior — não é possível verificar o prazo do exame periódico.");
    } else {
      const proximo = new Date(ref);
      proximo.setMonth(proximo.getMonth() + meses);
      if (d.exameClinico !== "sim" && proximo < h) {
        falta.push(`Exame periódico FORA DE PRAZO (devia ter sido feito até ${formatar(proximo)}; periodicidade ${meses === 12 ? "anual" : "de 2 em 2 anos"}).`);
      } else if (d.exameClinico !== "sim") {
        ok.push(`Exame periódico ainda dentro do prazo (próximo até ${formatar(proximo)}).`);
      }
    }
  }

  if (d.modalidade === "retorno") {
    if (d.diasAusencia === null) {
      falta.push("Indicar quantos dias o trabalhador esteve ausente.");
    } else if (d.diasAusencia >= 30) {
      if (d.exameClinico !== "sim")
        falta.push(`Ausência de ${d.diasAusencia} dias (≥ 30) — exame de retorno OBRIGATÓRIO no 1.º dia útil do regresso.`);
      else ok.push("Exame de retorno realizado (ausência ≥ 30 dias).");
    } else {
      ok.push(`Ausência de ${d.diasAusencia} dias (< 30) — exame de retorno não é obrigatório pelo art. 28.º e).`);
    }
  }

  if (d.modalidade === "mudanca") {
    if (!d.riscoDiferente) {
      ok.push("A nova função não tem risco diferente — exame de mudança de função pode não ser exigido.");
    } else if (d.exameClinico !== "sim") {
      falta.push("Exame de mudança de função em falta — deve ser feito ANTES da mudança" +
        (d.dataMudanca ? ` (${formatar(d.dataMudanca)}).` : "."));
    } else if (d.dataMudanca && d.dataExame && d.dataExame > d.dataMudanca) {
      falta.push("Exame de mudança de função feito depois da mudança (devia ser antes).");
    } else {
      ok.push("Exame de mudança de função realizado.");
    }
  }

  if (d.modalidade === "demissao") {
    // Só obrigatório se o último exame tiver mais de 135 dias (menores/>45) ou 90 dias (18-45)
    const limiteDias = (d.idade !== null && (d.idade < 18 || d.idade > 45)) ? 135 : 90;
    if (!d.dataFimContrato) {
      falta.push("Indicar a data do fim do contrato.");
    } else if (d.ultimoExame && diasEntre(d.ultimoExame, d.dataFimContrato) <= limiteDias) {
      ok.push(`Último exame tem menos de ${limiteDias} dias — exame de demissão não obrigatório.`);
    } else if (d.exameClinico !== "sim") {
      falta.push(`Exame de demissão em falta — fazer até ${formatar(somarDiasUteis(d.dataFimContrato, 10))} (10 dias úteis após o fim do contrato).`);
    } else {
      ok.push("Exame de demissão realizado.");
    }
  }

  // --- Exame clínico em geral ---
  if (d.exameClinico === "sim" && !d.dataExame) falta.push("Indicar a data do exame clínico realizado.");

  // --- Riscos elevados ---
  if (temRisco) {
    ok.push(`Risco elevado / doença crónica identificado → exames periódicos ANUAIS (art. 28.º d)).`);
    if (d.complementares === "naoNecessarios")
      falta.push("Actividade de risco elevado: avaliar necessidade de exames complementares (critério do Médico do Trabalho).");
  }

  // --- Exames complementares ---
  if (d.complementares === "pendentes")
    falta.push("Exames complementares pedidos mas ainda sem resultado" + (d.quaisComplementares ? `: ${d.quaisComplementares}.` : "."));
  if (d.complementares === "normais") ok.push("Exames complementares realizados, sem alterações.");
  if (d.complementares === "alterados")
    falta.push("Exames complementares COM ALTERAÇÕES — necessária reavaliação clínica.");

  // --- Encaminhamento (Fichas GMST / SAÚDE 28) ---
  const encaminhar = d.especialidades.length > 0 || (d.queixas && d.complementares === "alterados");
  if (d.especialidades.length > 0)
    falta.push("Encaminhar para consulta de: " + d.especialidades.join(", ") + " (emitir Ficha de Encaminhamento).");
  else if (d.queixas)
    falta.push("Há queixas registadas — o médico deve decidir se é preciso encaminhar para especialidade.");

  // --- Decidir o estado ---
  let estado;
  const bloqueia = falta.some(f => /em falta|FORA DE PRAZO|OBRIGATÓRIO|pendentes|sem resultado|Preencher|Indicar|fora do prazo|depois da mudança/.test(f));

  if (bloqueia) {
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

  // --- AAL (art. 30.º) ---
  let validade = null;
  if (estado !== "pendente") {
    if (!d.medico || !d.oma) falta.push("Identificar o Médico do Trabalho e o n.º OMA (obrigatório no AAL).");
    if (estado === "apto" || estado === "restricoes") {
      validade = new Date(d.dataExame || h);
      validade.setMonth(validade.getMonth() + meses);
    }
    falta.push("Emitir o Atestado de Aptidão Laboral (AAL) em DUPLICADO: 1.ª via para os RH, 2.ª via ao trabalhador (com protocolo).");
    falta.push("Submeter o AAL à entidade competente para HOMOLOGAÇÃO (art. 30.º n.º 3).");
    falta.push("Anotar as observações na Ficha Clínica (guardar pelo menos 20 anos; sem raça/nacionalidade/etnia).");
  }

  return { estado, falta, ok, validade, encaminhar, meses };
}

// ---------- Ler formulário ----------

function lerFormulario() {
  const nasc = lerData("nascimento");
  const dias = $("diasAusencia").value;
  return {
    nome: $("nome").value.trim(),
    nascimento: nasc,
    idade: calcularIdade(nasc),
    numEmpregado: $("numEmpregado").value.trim(),
    empresa: $("empresa").value.trim(),
    funcao: $("funcao").value.trim(),
    sector: $("sector").value,
    modalidade: $("modalidade").value,
    ultimoExame: lerData("dataUltimoExame"),
    dataInicio: lerData("dataInicio"),
    urgente: $("urgente").checked,
    diasAusencia: dias === "" ? null : Number(dias),
    motivoAusencia: $("motivoAusencia").value,
    dataMudanca: lerData("dataMudanca"),
    riscoDiferente: $("riscoDiferente").checked,
    dataFimContrato: lerData("dataFimContrato"),
    riscos: marcados("listaRiscos"),
    cronica: $("doencaCronica").checked,
    exameClinico: $("exameClinico").value,
    dataExame: lerData("dataExame"),
    complementares: $("complementares").value,
    quaisComplementares: $("quaisComplementares").value.trim(),
    queixas: $("queixas").value.trim(),
    especialidades: marcados("listaEspecialidades"),
    parecer: $("parecer").value,
    recomendacoes: $("recomendacoes").value.trim(),
    medico: $("medico").value.trim(),
    oma: $("oma").value.trim()
  };
}

// ---------- Mostrar resultado ----------

function caixa(marcada) { return marcada ? "☒" : "☐"; }

// Pré-visualização do AAL (modelo do Anexo II)
function htmlAAL(d, r) {
  const v = (x) => x || "<span class='linha'></span>";
  return `
  <div class="papel">
    <h4>ATESTADO DE APTIDÃO LABORAL</h4>
    <p>Atesto para os devidos efeitos, que o Sr.(a) <b>${v(d.nome)}</b>, empregado n.º ${v(d.numEmpregado)},
    de <b>${d.idade ?? "__"}</b> anos de idade, a exercer a actividade laboral como <b>${v(d.funcao)}</b>,
    a pedido da empresa <b>${v(d.empresa)}</b>, efectuou exame médico <b>${NOMES_MODALIDADE[d.modalidade]}</b>
    em ${formatar(d.dataExame)}.</p>
    <p>Sendo considerado (a):</p>
    <p>${caixa(r.estado === "apto")} Apto (a) para exercer a função;<br>
       ${caixa(r.estado === "restricoes")} Apto (a) para exercer a função com restrições;<br>
       ${caixa(r.estado === "inapto")} Inapto(a) para exercer a função;<br>
       ${caixa(r.estado === "reavaliar")} Inapto (a) até nova avaliação clínica</p>
    <p>Válido até ${formatar(r.validade)}</p>
    <p><i>Recomendações à entidade patronal:</i> ${d.recomendacoes || "—"}</p>
    <div class="assinatura">Data: ${formatar(hoje())}<br><br>
      Médico do Trabalho: ${v(d.medico)}<br>N.º OMA: ${v(d.oma)}</div>
  </div>`;
}

// Pré-visualização da Ficha de Encaminhamento (mistura GMST + SAÚDE 28)
function htmlEncaminhamento(d) {
  const lista = ESPECIALIDADES.map(e => `${caixa(d.especialidades.includes(e))} ${e}`).join("<br>");
  return `
  <div class="papel">
    <h4>FICHA DE ENCAMINHAMENTO DA MEDICINA DO TRABALHO</h4>
    <p>Nome: <b>${d.nome || "____"}</b> &nbsp; Idade: <b>${d.idade ?? "__"}</b><br>
       Empresa: <b>${d.empresa || "____"}</b> &nbsp; Função: <b>${d.funcao || "____"}</b><br>
       Data de nascimento: ${formatar(d.nascimento)}</p>
    <p>Após a avaliação médica no âmbito de Saúde Ocupacional onde apresentou as queixas/sintomas seguintes:</p>
    <p><i>${d.queixas || "(sem queixas registadas)"}</i></p>
    <p>Ser encaminhado para consulta de:<br>${lista}</p>
    <p>Sou a encaminhar o trabalhador para que seja observado visando um diagnóstico e eventual tratamento.</p>
    <div class="assinatura">Data: ${formatar(hoje())}<br><br>
      Médico(a): ${d.medico || "____"}<br>Ordem dos Médicos de Angola n.º ${d.oma || "____"}</div>
  </div>`;
}

function mostrarResultado(d, r) {
  const est = $("estado");
  est.className = "est-" + r.estado;
  est.textContent = NOMES_ESTADO[r.estado];

  // Lista "O que falta" + itens em ordem (a verde)
  $("falta").innerHTML =
    (r.falta.length ? r.falta.map(f => `<li>${f}</li>`).join("") : "<li>Nada em falta.</li>") +
    r.ok.map(o => `<li class="ok">${o}</li>`).join("");

  // Documento: encaminhamento se houver especialidade/queixas, AAL se não estiver pendente
  let docs = "";
  if (r.encaminhar || d.especialidades.length) docs += htmlEncaminhamento(d);
  if (r.estado !== "pendente") docs += htmlAAL(d, r);
  if (!docs) docs = "<p><i>O AAL só pode ser emitido quando não houver pendências. Rascunho:</i></p>" + htmlAAL(d, r);
  $("documento").innerHTML = docs;

  $("resultado").hidden = false;
  $("resultado").scrollIntoView({ behavior: "smooth" });
}

// ---------- Exemplos de preenchimento rápido ----------

function marcar(containerId, valores) {
  document.querySelectorAll("#" + containerId + " input").forEach(c => {
    c.checked = valores.includes(c.value);
  });
}

function preencherExemplo(n) {
  $("formulario").reset();
  const h = hoje();
  const anosAtras = (a) => paraInput(somarDias(h, -Math.round(a * 365.25)));
  const diasAtras = (x) => paraInput(somarDias(h, -x));

  if (n === 1) {
    // Periódico, 30 anos, tudo em ordem, parecer Apto
    $("nome").value = "Maria João Domingos";
    $("nascimento").value = anosAtras(30);
    $("numEmpregado").value = "412";
    $("empresa").value = "Kwanza Logística, Lda.";
    $("funcao").value = "Assistente Administrativa";
    $("sector").value = "comercio";
    $("modalidade").value = "periodico";
    $("dataUltimoExame").value = diasAtras(700);
    $("exameClinico").value = "sim";
    $("dataExame").value = diasAtras(2);
    $("complementares").value = "normais";
    $("quaisComplementares").value = "Rastreio da visão, análises de rotina";
    $("parecer").value = "apto";
    $("medico").value = "Dr. António Kiala";
    $("oma").value = "1234";
    marcar("listaRiscos", []);
    marcar("listaEspecialidades", []);
  }

  if (n === 2) {
    // Admissão, 50 anos, minas, ainda sem exame e complementares pendentes
    $("nome").value = "Paulo Manuel Sebastião";
    $("nascimento").value = anosAtras(50);
    $("numEmpregado").value = "961";
    $("empresa").value = "Mineira do Leste, S.A.";
    $("funcao").value = "Mecânico Auto de Pesados";
    $("sector").value = "industrial";
    $("modalidade").value = "admissao";
    $("dataInicio").value = paraInput(somarDias(h, 7));
    $("exameClinico").value = "nao";
    $("complementares").value = "pendentes";
    $("quaisComplementares").value = "Audiometria, espirometria, RX tórax";
    marcar("listaRiscos", [RISCOS_ELEVADOS[1], RISCOS_ELEVADOS[11]]);
    marcar("listaEspecialidades", []);
  }

  if (n === 3) {
    // Retorno após 40 dias de ausência por acidente, com queixas lombares
    $("nome").value = "Joaquim Lukeny Cassule";
    $("nascimento").value = anosAtras(38);
    $("numEmpregado").value = "205";
    $("empresa").value = "Global Construções, Lda.";
    $("funcao").value = "Operador de Grua";
    $("sector").value = "industrial";
    $("modalidade").value = "retorno";
    $("dataUltimoExame").value = diasAtras(300);
    $("diasAusencia").value = "40";
    $("motivoAusencia").value = "acidente";
    $("exameClinico").value = "sim";
    $("dataExame").value = diasAtras(0);
    $("complementares").value = "alterados";
    $("quaisComplementares").value = "RX coluna lombar";
    $("queixas").value = "Dor lombar persistente ao levantar pesos; formigueiro na perna esquerda; visão turva ao fim do dia.";
    marcar("listaRiscos", [RISCOS_ELEVADOS[0]]);
    marcar("listaEspecialidades", ["Ortopedia", "Medicina Física e de Reabilitação", "Oftalmologia"]);
    $("medico").value = "Dra. Isabel Ngola";
    $("oma").value = "5678";
  }

  mostrarCamposDaModalidade();
}

// ---------- Ligar tudo ----------

criarCheckboxes("listaRiscos", RISCOS_ELEVADOS);
criarCheckboxes("listaEspecialidades", ESPECIALIDADES);
mostrarCamposDaModalidade();

$("modalidade").addEventListener("change", mostrarCamposDaModalidade);

$("formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const d = lerFormulario();
  mostrarResultado(d, avaliar(d));
});

document.querySelectorAll("[data-exemplo]").forEach(b => {
  b.addEventListener("click", () => preencherExemplo(Number(b.dataset.exemplo)));
});

$("btnLimpar").addEventListener("click", () => {
  $("formulario").reset();
  mostrarCamposDaModalidade();
  $("resultado").hidden = true;
});

// Atalho: abrir index.html#exemplo=2 preenche e verifica logo (útil para screenshots)
const m = location.hash.match(/exemplo=(\d)/);
if (m) {
  preencherExemplo(Number(m[1]));
  $("btnVerificar").click();
}
