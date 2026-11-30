import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { assinaturaApi, authApi, mensagemErro } from "../api/client";
import { CATEGORIAS, CORES_CATEGORIA, type Assinatura, type Categoria, type GastoMensal, type ResumoGastos } from "../api/types";
import { CategoriaIcone, corDe } from "../components/Categoria";
import Meta from "../components/Meta";
import Modal from "../components/Modal";
import NovaMeta from "../components/NovaMeta";
import { diasAteCobranca, moeda } from "../utils";

export default function Dashboard() {
  const [resumo, setResumo] = useState<ResumoGastos | null>(null);
  const [lista, setLista] = useState<Assinatura[]>([]);
  const [historico, setHistorico] = useState<GastoMensal[]>([]);
  const [erro, setErro] = useState("");
  const [criandoMeta, setCriandoMeta] = useState(false);

  useEffect(() => {
    Promise.all([assinaturaApi.resumo(), assinaturaApi.listar(), assinaturaApi.historico(6)])
      .then(([r, l, h]) => { setResumo(r); setLista(l); setHistorico(h); })
      .catch((e) => setErro(mensagemErro(e)));
  }, []);

  async function salvarMeta(valor: number | null) {
    const u = await authApi.definirMeta(valor);
    setResumo((r) => r && { ...r, metaMensal: u.metaMensal });
  }

  async function salvarMetaCategoria(categoria: Categoria, valor: number | null) {
    await authApi.definirMetaCategoria(categoria, valor);
    setResumo((r) => r && {
      ...r, metasPorCategoria: { ...r.metasPorCategoria, [categoria]: valor ?? undefined },
    });
  }

  if (erro) return <p className="erro">{erro}</p>;
  if (!resumo) return <p className="muted">Carregando...</p>;

  const dadosGrafico = Object.entries(resumo.gastosPorCategoria).map(([cat, valor]) => ({
    categoria: cat as Categoria,
    nome: CATEGORIAS[cat as Categoria],
    valor: Number(valor),
  }));

  const meta = resumo.metaMensal;
  const categorias = Object.keys(CATEGORIAS) as Categoria[];
  const comMeta = categorias.filter((c) => resumo.metasPorCategoria[c]);
  const semMeta = categorias.filter((c) => !resumo.metasPorCategoria[c]);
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
      <section className="resumo">
        <div className="stats">
          <div className="stat principal"><span>Gasto mensal</span><strong>{moeda(resumo.totalMensal)}</strong></div>
          <div className="stat"><span>Projeção anual</span><strong>{moeda(resumo.totalAnual)}</strong></div>
          <div className="stat"><span>Assinaturas ativas</span><strong>{resumo.quantidadeAssinaturas}</strong></div>
        </div>
        {dadosGrafico.length > 0 && (
          <div className="faixa" aria-hidden="true">
            {dadosGrafico.map((d) => (
              <div key={d.categoria} style={{ ...corDe(d.categoria), flexGrow: d.valor }} title={`${d.nome}: ${moeda(d.valor)}`}>
                <CategoriaIcone categoria={d.categoria} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="card meta">
        <Meta titulo="Meta de orçamento mensal" gasto={resumo.totalMensal} meta={meta} onSalvar={salvarMeta}
          ajuda="Defina um limite de gasto mensal para ser avisado quando passar dele." />
        <h2 className="metas-titulo">Metas por categoria</h2>
        <div className="metas-categorias">
          {comMeta.map((c) => (
            <Meta key={c} categoria={c} titulo={CATEGORIAS[c]} gasto={resumo.gastosPorCategoria[c] ?? 0}
              meta={resumo.metasPorCategoria[c] ?? null} onSalvar={(v) => salvarMetaCategoria(c, v)} />
          ))}
          {comMeta.length === 0 && (
            <div className="meta-categoria exemplo" style={corDe("STREAMING")}>
              <div className="meta-topo">
                <h2><CategoriaIcone categoria="STREAMING" />Streaming</h2>
                <span className="selo">Exemplo</span>
              </div>
              <p className="muted">{moeda(30)} de {moeda(50)} (60%)</p>
              <div className="barra"><div style={{ width: "60%" }} /></div>
            </div>
          )}
          {semMeta.length > 0 && (
            <button className="nova-meta" onClick={() => setCriandoMeta(true)}>
              <span className="mais" aria-hidden="true">+</span>
              {comMeta.length === 0 ? "Criar primeira meta" : "Nova meta"}
            </button>
          )}
        </div>
        <Modal titulo="Nova meta por categoria" aberto={criandoMeta} onFechar={() => setCriandoMeta(false)}>
          <NovaMeta categorias={semMeta} onSalvar={salvarMetaCategoria} onFechar={() => setCriandoMeta(false)} />
        </Modal>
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
                    {dadosGrafico.map((d) => <Cell key={d.categoria} fill={CORES_CATEGORIA[d.categoria]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => moeda(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="legenda">
                {dadosGrafico.map((d) => (
                  <li key={d.categoria}>
                    <CategoriaIcone categoria={d.categoria} />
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
                  <div className="com-icone">
                    <CategoriaIcone categoria={a.categoria} />
                    <div>
                      <strong>{a.nome}</strong>
                      <small className="muted">
                        Dia {a.dataCobranca} • {a.dias === 0 ? "hoje" : a.dias === 1 ? "amanhã" : `em ${a.dias} dias`}
                      </small>
                    </div>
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
            <Bar dataKey="total" name="Total" fill="#7c3aed" radius={[6, 6, 0, 0]}>
              {dadosHistorico.map((g) => <Cell key={g.mes} fill={meta && g.total > meta ? "#dc2626" : "#7c3aed"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
