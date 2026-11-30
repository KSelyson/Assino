import { useId, type CSSProperties } from "react";
import { CATEGORIAS, CORES_CATEGORIA, type Categoria } from "../api/types";

const DESENHOS: Record<Categoria, string> = {
  STREAMING: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M10 8v5l4-2.5z M8 21h8",
  MUSICA: "M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  JOGOS: "M7 7h10a5 5 0 0 1 5 5v2.5a3 3 0 0 1-5.4 1.8L15.5 15h-7l-1.1 1.3A3 3 0 0 1 2 14.5V12a5 5 0 0 1 5-5z M7 10v3 M5.5 11.5h3 M15 11h.01 M18 12h.01",
  CLOUD: "M7 19a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 10.1 4.5 4.5 0 0 1 17.5 19z",
  SOFTWARE: "M8 7l-5 5 5 5 M16 7l5 5-5 5 M13.5 4l-3 16",
  EDUCACAO: "M2 9l10-5 10 5-10 5z M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5 M22 9v6",
  ALIMENTACAO: "M5 3v6a3 3 0 0 0 6 0V3 M8 3v18 M19 21V3c-3 1.5-4 5-4 10h4",
  SAUDE: "M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.3c0 6.2-9 11.7-9 11.7z",
  TRANSPORTE: "M4 16v-4l2-6h12l2 6v4z M4 12h16 M6 16v3 M18 16v3 M7.5 14h.01 M16.5 14h.01",
  OUTROS: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
};

/** Expõe a cor da categoria ao CSS como --cor. */
export const corDe = (c: Categoria) => ({ "--cor": CORES_CATEGORIA[c] }) as CSSProperties;

/** Símbolo da categoria; o nome dela deve aparecer em texto por perto. */
export function CategoriaIcone({ categoria }: { categoria: Categoria }) {
  return (
    <span className="cat-icone" style={corDe(categoria)} title={CATEGORIAS[categoria]}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={DESENHOS[categoria]} /></svg>
    </span>
  );
}

interface PickerProps<T extends Categoria | ""> {
  rotulo: string;
  /** "" representa todas as categorias. */
  opcoes: T[];
  valor: T;
  onChange: (valor: T) => void;
}

export function CategoriaPicker<T extends Categoria | "">({ rotulo, opcoes, valor, onChange }: PickerProps<T>) {
  const nome = useId();
  return (
    <fieldset className="picker">
      <legend>{rotulo}</legend>
      <div className="chips">
        {opcoes.map((c) => (
          <label key={c} className="chip" style={c ? corDe(c) : undefined}>
            <input type="radio" name={nome} checked={c === valor} onChange={() => onChange(c)} />
            {c ? <><CategoriaIcone categoria={c} />{CATEGORIAS[c as Categoria]}</> : "Todas"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
