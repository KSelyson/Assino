package com.assino.service;

import com.assino.exception.ResourceNotFoundException;
import com.assino.model.CategoriaAssinatura;
import com.assino.model.Usuario;
import com.assino.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Consultas de usuário.
 */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    public Usuario buscarPorEmail(String email) {
        return usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));
    }

    /** Define a meta de gasto mensal; {@code null} remove a meta. */
    @Transactional
    public Usuario definirMeta(String email, BigDecimal valor) {
        Usuario u = buscarPorEmail(email);
        u.setMetaMensal(valor);
        return usuarioRepository.save(u);
    }

    /** Define a meta mensal de uma categoria; {@code null} remove a meta. */
    @Transactional
    public void definirMetaCategoria(String email, CategoriaAssinatura categoria, BigDecimal valor) {
        Usuario u = buscarPorEmail(email);
        if (valor == null) u.getMetasPorCategoria().remove(categoria);
        else u.getMetasPorCategoria().put(categoria, valor);
        usuarioRepository.save(u);
    }
}
