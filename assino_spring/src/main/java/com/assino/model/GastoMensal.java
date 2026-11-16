package com.assino.model;

import java.math.BigDecimal;

/** Total gasto com assinaturas em um mês (mes no formato yyyy-MM). */
public record GastoMensal(String mes, BigDecimal total) {
}
