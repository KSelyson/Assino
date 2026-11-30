export type Categoria =
  | "STREAMING" | "MUSICA" | "JOGOS" | "CLOUD" | "SOFTWARE"
  | "EDUCACAO" | "ALIMENTACAO" | "SAUDE" | "TRANSPORTE" | "OUTROS";

export const CATEGORIAS: Record<Categoria, string> = {
  STREAMING: "Streaming",
  MUSICA: "Música",
  JOGOS: "Jogos",
  CLOUD: "Nuvem",
  SOFTWARE: "Software",
  EDUCACAO: "Educação",
  ALIMENTACAO: "Alimentação",
  SAUDE: "Saúde",
  TRANSPORTE: "Transporte",
  OUTROS: "Outros",
};

export const CORES_CATEGORIA: Record<Categoria, string> = {
  STREAMING: "#f43f5e",
  MUSICA: "#16a34a",
  JOGOS: "#8b5cf6",
  CLOUD: "#0284c7",
  SOFTWARE: "#0d9488",
  EDUCACAO: "#d97706",
  ALIMENTACAO: "#c2410c",
  SAUDE: "#db2777",
  TRANSPORTE: "#2563eb",
  OUTROS: "#64748b",
};

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  metaMensal: number | null;
  dataCriacao: string;
}

export interface Assinatura {
  id: number;
  nome: string;
  descricao: string | null;
  valor: number;
  dataCobranca: number;
  categoria: Categoria;
  ativa: boolean;
  dataCriacao: string;
  dataAtualizacao: string;
}

export type AssinaturaInput = Omit<Assinatura, "id" | "dataCriacao" | "dataAtualizacao">;

export interface ResumoGastos {
  totalMensal: number;
  totalAnual: number;
  quantidadeAssinaturas: number;
  gastosPorCategoria: Partial<Record<Categoria, number>>;
  metaMensal: number | null;
  metasPorCategoria: Partial<Record<Categoria, number>>;
}

export interface GastoMensal {
  mes: string; // yyyy-MM
  total: number;
}

export interface ErroApi {
  status: number;
  mensagem: string;
  campos?: Record<string, string>;
}
