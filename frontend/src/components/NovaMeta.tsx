import { useState, type FormEvent } from "react";
import { mensagemErro } from "../api/client";
import type { Categoria } from "../api/types";
import { CategoriaPicker } from "./Categoria";

interface Props {
  /** Categorias que ainda não têm meta. */
  categorias: Categoria[];
  onSalvar: (categoria: Categoria, valor: number) => Promise<void>;
  onFechar: () => void;
}

export default function NovaMeta({ categorias, onSalvar, onFechar }: Props) {
  const [categoria, setCategoria] = useState(categorias[0]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const valor = Number(texto.replace(",", "."));
    if (!(valor > 0)) return setErro("Informe um valor maior que zero.");
    try {
      await onSalvar(categoria, valor);
      onFechar();
    } catch (err) {
      setErro(mensagemErro(err));
    }
  }

  return (
    <form className="form" onSubmit={enviar}>
      <CategoriaPicker rotulo="Categoria" opcoes={categorias} valor={categoria} onChange={setCategoria} />
      <label>
        Limite por mês (R$)
        <input inputMode="decimal" placeholder="50,00" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
      </label>
      {erro && <p className="erro">{erro}</p>}
      <div className="form-acoes">
        <button type="button" className="btn btn-sec" onClick={onFechar}>Cancelar</button>
        <button className="btn">Criar meta</button>
      </div>
    </form>
  );
}
