import { useState } from "react";
import { mensagemErro } from "../api/client";
import type { Categoria } from "../api/types";
import { moeda } from "../utils";
import { CategoriaIcone, corDe } from "./Categoria";

interface Props {
  titulo: string;
  /** Só nas metas por categoria. */
  categoria?: Categoria;
  gasto: number;
  meta: number | null;
  ajuda?: string;
  /** Recebe null para remover a meta. */
  onSalvar: (valor: number | null) => Promise<void>;
}

/** Meta de gasto com edição, barra de progresso e alertas. */
export default function Meta({ titulo, categoria, gasto, meta, ajuda, onSalvar }: Props) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const uso = meta ? (gasto / meta) * 100 : 0;

  async function salvar(valor: number | null) {
    if (valor !== null && !(valor > 0)) return setErro("Informe um valor maior que zero.");
    try {
      await onSalvar(valor);
      setEditando(false);
      setErro("");
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }

  return (
    <div className={categoria && "meta-categoria"} style={categoria && corDe(categoria)}>
      <div className="meta-topo">
        <h2>{categoria && <CategoriaIcone categoria={categoria} />}{titulo}</h2>
        {!editando && (
          <button className="btn-link" aria-label={`${meta ? "Alterar" : "Definir"} meta: ${titulo}`}
            onClick={() => { setTexto(meta ? String(meta).replace(".", ",") : ""); setEditando(true); }}>
            {meta ? "Alterar" : "Definir meta"}
          </button>
        )}
      </div>
      {editando ? (
        <form className="meta-form" onSubmit={(e) => { e.preventDefault(); salvar(Number(texto.replace(",", "."))); }}>
          <input inputMode="decimal" placeholder="Ex.: 150,00" aria-label={`Valor da meta: ${titulo}`} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
          <button className="btn">Salvar</button>
          {meta && <button type="button" className="btn btn-sec" onClick={() => salvar(null)}>Remover meta</button>}
          <button type="button" className="btn-link" onClick={() => { setEditando(false); setErro(""); }}>Cancelar</button>
        </form>
      ) : meta ? (
        <>
          <p className="muted">{moeda(gasto)} de {moeda(meta)} ({uso.toFixed(0)}%)</p>
          <div className="barra" role="progressbar" aria-label={titulo} aria-valuenow={Math.min(Math.round(uso), 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className={uso > 100 ? "excedido" : uso >= 80 ? "atencao" : ""} style={{ width: `${Math.min(uso, 100)}%` }} />
          </div>
          {uso > 100 ? (
            <p className="alerta">Você passou da meta em {moeda(gasto - meta)}. Reveja suas assinaturas.</p>
          ) : uso >= 80 ? (
            <p className="alerta atencao">Atenção: você já usou {uso.toFixed(0)}% da meta.</p>
          ) : (
            <p className="ok-texto">Dentro da meta. Ainda restam {moeda(meta - gasto)}.</p>
          )}
        </>
      ) : (
        <p className="muted">{ajuda ?? `Gasto atual: ${moeda(gasto)}`}</p>
      )}
      {erro && <p className="erro">{erro}</p>}
    </div>
  );
}
