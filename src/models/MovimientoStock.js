/**
 * CL-05: Representa un movimiento de entrada (INGRESO) o salida (EGRESO) de stock.
 */
export class MovimientoStock {
  /**
   * @param {Object} [datos]
   * @param {string} [datos.idMovimiento]
   * @param {'INGRESO'|'EGRESO'} [datos.tipoMovimiento]
   * @param {number} [datos.cantidad]
   * @param {string} [datos.fechaHora]
   */
  constructor({
    idMovimiento = '',
    tipoMovimiento = 'INGRESO',
    cantidad = 0,
    fechaHora = ''
  } = {}) {
    this.idMovimiento = idMovimiento || `MOV-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.tipoMovimiento = tipoMovimiento;
    this.cantidad = Number(cantidad);
    this.fechaHora = fechaHora;
  }

  /**
   * Crea un MovimientoStock a partir de un delta numérico con signo.
   * @param {number} delta
   * @returns {MovimientoStock}
   */
  static desdeDelta(delta) {
    const tipoMovimiento = delta > 0 ? 'INGRESO' : 'EGRESO';
    return new MovimientoStock({
      tipoMovimiento,
      cantidad: Math.abs(delta)
    });
  }

  /**
   * Valida que el tipo de movimiento y la cantidad sean consistentes.
   * @returns {boolean}
   */
  validarMovimiento() {
    const tipoValido = this.tipoMovimiento === 'INGRESO' || this.tipoMovimiento === 'EGRESO';
    const cantidadValida =
      typeof this.cantidad === 'number' &&
      Number.isFinite(this.cantidad) &&
      this.cantidad > 0;
    return tipoValido && cantidadValida;
  }

  /**
   * Calcula el nuevo stock proyectado a partir del stock actual.
   * @param {number} stockActual
   * @returns {number}
   */
  calcularNuevoStock(stockActual) {
    if (this.tipoMovimiento === 'INGRESO') {
      return stockActual + this.cantidad;
    }
    return stockActual - this.cantidad;
  }

  /**
   * Sella la fecha/hora y retorna el comprobante del movimiento.
   * @returns {{idMovimiento: string, tipoMovimiento: string, cantidad: number, fechaHora: string}}
   */
  registrarMovimiento() {
    if (!this.validarMovimiento()) {
      throw new Error('Movimiento de stock inválido.');
    }
    this.fechaHora = this.fechaHora || new Date().toISOString();
    return {
      idMovimiento: this.idMovimiento,
      tipoMovimiento: this.tipoMovimiento,
      cantidad: this.cantidad,
      fechaHora: this.fechaHora
    };
  }
}

