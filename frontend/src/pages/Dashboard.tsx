import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { assinaturaApi, authApi, mensagemErro } from "../api/client";
import { CATEGORIAS, type Assinatura, type Categoria, type GastoMensal, type ResumoGastos } from "../api/types";
import { diasAteCobranca, moeda } from "../utils";

const CORES = ["#7c3aed", "#06b6d4", "#f59e0b", "#10b981", "#ef4444", "#3b82f6", "#ec4899", "#84cc16", "#f97316", "#6b7280"];

export default function Dashboard() {
  const [resumo, setResumo] = useState<ResumoGastos | null>(null);
  const [lista, setLista] = useState<Assinatura[]>([]);
  const [historico, setHistorico] = useState<GastoMensal[]>([]);
  const [erro, setErro] = useState("");
  const [editandoMeta, setEditandoMeta] = useState(false);
  const [metaTexto, setMetaTexto] = useState("");
  const [erroMeta, setErroMeta] = useState("");

  useEffect(() => {
    Promise.all([assinaturaApi.resumo(), assinaturaApi.listar(), assinaturaApi.historico(6)])
      .then(([r, l, h]) => { setResumo(r); setLista(l); setHistorico(h); })
      .catch((e) => setErro(mensagemErro(e)));
  }, []);

  async function salvarMeta(valor: number | null) {
    if (valor !== null && !(valor > 0)) return setErroMeta("Informe um valor maior que zero.");
    try {
      const u = await authApi.definirMeta(valor);
      setResumo((r) => r && { ...r, metaMensal: u.metaMensal });
      setEditandoMeta(false);
      setErroMeta("");
    } catch (e) {
      setErroMeta(mensagemErro(e));
    }
  }

  if (erro) return <p className="erro">{erro}</p>;
  if (!resumo) return <p className="muted">Carregando...</p>;

  const dadosGrafico = Object.entries(resumo.gastosPorCategoria).map(([cat, valor]) => ({
    nome: CATEGORIAS[cat as Categoria] ?? cat,
    valor: Number(valor),
  }));

  const meta = resumo.metaMensal;
  const usoMeta = meta ? (resumo.totalMensal / meta) * 100 : 0;
  const nomeMes = (m: string) => {
    const [ano, mes] = m.split("-").map(Number);
    return new Date(ano, mes - 1, 1).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
  };
  const dadosHistorico = historico.map((g) => ({ mes: nomeMes(g.mes), total: Number(g.total) }));

  const proximas = lista
    .filter((a) => a.ativa)
    .map((a) => ({ ...a, dias: diasAteCobranca(a.dataCobranca) }))
    .sort((a, b) => a.dias - b.dias)
    .slice(0, 5);

  return (
    <>
      <h1 className="titulo">Painel</h1>
      <div className="stats">
        <div className="card stat"><span>Gasto mensal</span><strong>{moeda(resumo.totalMensal)}</strong></div>
        <div className="card stat"><span>Projeção anual</span><strong>{moeda(resumo.totalAnual)}</strong></div>
        <div className="card stat"><span>Assinaturas ativas</span><strong>{resumo.quantidadeAssinaturas}</strong></div>
      </div>

      <div className="card meta">
        <div className="meta-topo">
          <h2>Meta de orçamento mensal</h2>
          {!editandoMeta && (
            <button className="btn-link" onClick={() => { setMetaTexto(meta ? String(meta).replace(".", ",") : ""); setEditandoMeta(true); }}>
              {meta ? "Alterar" : "Definir meta"}
            </button>
          )}
        </div>
        {editandoMeta ? (
          <form className="meta-form" onSubmit={(e) => { e.preventDefault(); salvarMeta(Number(metaTexto.replace(",", "."))); }}>
            <input inputMode="decimal" placeholder="Ex.: 150,00" aria-label="Valor da meta" value={metaTexto} onChange={(e) => setMetaTexto(e.target.value)} autoFocus />
            <button className="btn">Salvar</button>
            {meta && <button type="button" className="btn btn-sec" onClick={() => salvarMeta(null)}>Remover meta</button>}
            <button type="button" className="btn-link" onClick={() => { setEditandoMeta(false); setErroMeta(""); }}>Cancelar</button>
          </form>
        ) : meta ? (
          <>
            <p className="muted">{moeda(resumo.totalMensal)} de {moeda(meta)} ({usoMeta.toFixed(0)}%)</p>
            <div className="barra" role="progressbar" aria-valuenow={Math.round(usoMeta)} aria-valuemin={0} aria-valuemax={100}>
              <div className={usoMeta > 100 ? "excedido" : usoMeta >= 80 ? "atencao" : ""} style={{ width: `${Math.min(usoMeta, 100)}%` }} />
            </div>
            {usoMeta > 100 ? (
              <p className="alerta">Você passou da meta em {moeda(resumo.totalMensal - meta)}. Reveja suas assinaturas.</p>
            ) : usoMeta >= 80 ? (
              <p className="alerta atencao">Atenção: você já usou {usoMeta.toFixed(0)}% da meta.</p>
            ) : (
              <p className="ok-texto">Dentro da meta. Ainda restam {moeda(meta - resumo.totalMensal)}.</p>
            )}
          </>
        ) : (
          <p className="muted">Defina um limite de gasto mensal para ser avisado quando passar dele.</p>
        )}
        {erroMeta && <p className="erro">{erroMeta}</p>}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Gastos por categoria</h2>
          {dadosGrafico.length === 0 ? (
            <p className="vazio">Nenhuma assinatura ativa. <Link to="/assinaturas">Cadastre a primeira</Link>.</p>
          ) : (
            <div className="grafico">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={dadosGrafico} dataKey="valor" nameKey="nome" innerRadius={55} outerRadius={95} paddingAngle={2}>
                    {dadosGrafico.map((_, i) => <Cell key={i} fill={CORES[i % CORES.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => moeda(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="legenda">
                {dadosGrafico.map((d, i) => (
                  <li key={d.nome}>
                    <span className="bolinha" style={{ background: CORES[i % CORES.length] }} />
                    {d.nome}<strong>{moeda(d.valor)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Próximas cobranças</h2>
          {proximas.length === 0 ? (
            <p className="vazio">Nada por aqui.</p>
          ) : (
            <ul className="lista-simples">
              {proximas.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.nome}</strong>
                    <small className="muted">
                      Dia {a.dataCobranca} • {a.dias === 0 ? "hoje" : a.dias === 1 ? "amanhã" : `em ${a.dias} dias`}
                    </small>
                  </div>
                  <strong>{moeda(a.valor)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card historico">
        <h2>Histórico de gastos (últimos 6 meses)</h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={dadosHistorico}>
            <XAxis dataKey="mes" tickLine={false} axisLine={false} />
            <YAxis tickFormatter={(v) => moeda(Number(v))} width={90} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => moeda(Number(v))} />
            {meta && (
              <ReferenceLine y={meta} stroke="#dc2626" strokeDasharray="4 4"
                label={{ value: "Meta", position: "insideTopLeft", fill: "#dc2626" }} />
            )}
            <Bar dataKey="total" name="Total" fill="#7c3aed" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
