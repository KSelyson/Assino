package com.assino.service;

import com.assino.dto.Dtos.AssinaturaRequest;
import com.assino.dto.Dtos.AssinaturaResponse;
import com.assino.exception.ResourceNotFoundException;
import com.assino.model.Assinatura;
import com.assino.model.CategoriaAssinatura;
import com.assino.model.GastoMensal;
import com.assino.model.ResumoGastos;
import com.assino.model.Usuario;
import com.assino.repository.AssinaturaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Regras de negócio das assinaturas.
 */
@Service
@RequiredArgsConstructor
public class AssinaturaService {

    private final AssinaturaRepository assinaturaRepository;
    private final UsuarioService usuarioService;

    @Transactional
    public AssinaturaResponse criar(AssinaturaRequest req, String email) {
        Usuario usuario = usuarioService.buscarPorEmail(email);
        Assinatura a = new Assinatura();
        a.setUsuario(usuario);
        aplicar(a, req);
        return AssinaturaResponse.de(assinaturaRepository.save(a));
    }

    @Transactional
    public AssinaturaResponse atualizar(Long id, AssinaturaRequest req, String email) {
        Assinatura a = buscarDoUsuario(id, email);
        aplicar(a, req);
        return AssinaturaResponse.de(assinaturaRepository.save(a));
    }

    @Transactional
    public void deletar(Long id, String email) {
        assinaturaRepository.delete(buscarDoUsuario(id, email));
    }

    @Transactional(readOnly = true)
    public AssinaturaResponse buscar(Long id, String email) {
        return AssinaturaResponse.de(buscarDoUsuario(id, email));
    }

    @Transactional(readOnly = true)
    public List<AssinaturaResponse> listar(String email) {
        return converter(assinaturaRepository.findByUsuarioId(idDe(email)));
    }

    @Transactional(readOnly = true)
    public List<AssinaturaResponse> listarAtivas(String email) {
        return converter(assinaturaRepository.findByUsuarioIdAndAtivaTrue(idDe(email)));
    }

    @Transactional(readOnly = true)
    public List<AssinaturaResponse> listarPorCategoria(String email, CategoriaAssinatura categoria) {
        return converter(assinaturaRepository.findByUsuarioIdAndCategoria(idDe(email), categoria));
    }

    /** Calcula o total mensal, anual e por categoria das assinaturas ativas. */
    @Transactional(readOnly = true)
    public ResumoGastos resumo(String email) {
        Usuario usuario = usuarioService.buscarPorEmail(email);
        List<Assinatura> ativas = assinaturaRepository.findByUsuarioIdAndAtivaTrue(usuario.getId());
        BigDecimal totalMensal = BigDecimal.ZERO;
        Map<String, BigDecimal> porCategoria = new TreeMap<>();
        for (Assinatura a : ativas) {
            totalMensal = totalMensal.add(a.getValor());
            String cat = a.getCategoria() != null ? a.getCategoria().name() : CategoriaAssinatura.OUTROS.name();
            porCategoria.merge(cat, a.getValor(), BigDecimal::add);
        }
        return new ResumoGastos(totalMensal, totalMensal.multiply(BigDecimal.valueOf(12)),
                ativas.size(), porCategoria, usuario.getMetaMensal(),
                new TreeMap<>(usuario.getMetasPorCategoria()));
    }

    /** Total mensal dos últimos {@code meses} meses, do mais antigo ao atual. */
    @Transactional(readOnly = true)
    public List<GastoMensal> historico(String email, int meses) {
        return historico(email, meses, YearMonth.now());
    }

    /**
     * Uma assinatura conta no mês M se foi criada até M e não estava cancelada antes de M.
     * shortcut: usa o valor atual da assinatura (mudanças de preço não são registradas) e
     * assinaturas excluídas somem do histórico; criar uma tabela de lançamentos se precisar disso.
     */
    List<GastoMensal> historico(String email, int meses, YearMonth ate) {
        List<Assinatura> todas = assinaturaRepository.findByUsuarioId(idDe(email));
        int n = Math.max(1, Math.min(meses, 24));
        List<GastoMensal> resultado = new ArrayList<>(n);
        for (YearMonth mes = ate.minusMonths(n - 1); !mes.isAfter(ate); mes = mes.plusMonths(1)) {
            BigDecimal total = BigDecimal.ZERO;
            for (Assinatura a : todas) {
                if (contaNoMes(a, mes)) total = total.add(a.getValor());
            }
            resultado.add(new GastoMensal(mes.toString(), total));
        }
        return resultado;
    }

    private boolean contaNoMes(Assinatura a, YearMonth mes) {
        if (a.getDataCriacao() == null || YearMonth.from(a.getDataCriacao()).isAfter(mes)) return false;
        if (Boolean.TRUE.equals(a.getAtiva())) return true;
        // inativas antigas não têm data de cancelamento: usa a última atualização
        LocalDateTime fim = a.getDataCancelamento() != null ? a.getDataCancelamento() : a.getDataAtualizacao();
        return fim == null || !YearMonth.from(fim).isBefore(mes);
    }

    private void aplicar(Assinatura a, AssinaturaRequest req) {
        a.setNome(req.nome());
        a.setDescricao(req.descricao());
        a.setValor(req.valor());
        a.setDataCobranca(req.dataCobranca());
        a.setCategoria(req.categoria());
        boolean ativa = req.ativa() == null || req.ativa();
        if (!ativa && a.getDataCancelamento() == null) a.setDataCancelamento(LocalDateTime.now());
        if (ativa) a.setDataCancelamento(null);
        a.setAtiva(ativa);
    }

    /** Garante que a assinatura pertence ao usuário logado. */
    private Assinatura buscarDoUsuario(Long id, String email) {
        Long usuarioId = idDe(email);
        return assinaturaRepository.findById(id)
                .filter(a -> a.getUsuario().getId().equals(usuarioId))
                .orElseThrow(() -> new ResourceNotFoundException("Assinatura não encontrada"));
    }

    private Long idDe(String email) {
        return usuarioService.buscarPorEmail(email).getId();
    }

    private List<AssinaturaResponse> converter(List<Assinatura> lista) {
        return lista.stream().map(AssinaturaResponse::de).toList();
    }
}
