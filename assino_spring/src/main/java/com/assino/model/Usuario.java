package com.assino.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.Map;

/**
 * Usuário do sistema.
 */
@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String nome;

    @NotBlank
    @Email
    @Column(nullable = false, unique = true)
    private String email;

    /** Senha armazenada como hash BCrypt. */
    @NotBlank
    @Column(nullable = false)
    private String senha;

    /** Limite de gasto mensal com assinaturas; nulo = sem meta. */
    @Column(name = "meta_mensal", precision = 10, scale = 2)
    private BigDecimal metaMensal;

    /** Metas secundárias: limite mensal por categoria. */
    @Builder.Default
    @ElementCollection
    @CollectionTable(name = "metas_categoria", joinColumns = @JoinColumn(name = "usuario_id"))
    @MapKeyEnumerated(EnumType.STRING)
    @MapKeyColumn(name = "categoria", length = 30)
    @Column(name = "valor", nullable = false, precision = 10, scale = 2)
    private Map<CategoriaAssinatura, BigDecimal> metasPorCategoria = new EnumMap<>(CategoriaAssinatura.class);

    @Column(name = "data_criacao", updatable = false)
    private LocalDateTime dataCriacao;

    @PrePersist
    void prePersist() {
        dataCriacao = LocalDateTime.now();
    }
}
