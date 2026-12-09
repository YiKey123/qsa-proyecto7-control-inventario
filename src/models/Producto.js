/**
 * CL-02: Entidad Producto del inventario.
 */
export class Producto {
  /**
   * @param {Object} [datos]
   * @param {string} [datos.idProducto]
   * @param {string} [datos.codigo]
   * @param {string} [datos.nombre]
   * @param {number} [datos.cantidadStock]
   * @param {number} [datos.stockMinimo]
   */
  constructor({
    idProducto = '',
    codigo = '',
    nombre = '',
    cantidadStock = 0,
    stockMinimo = 0
  } = {}) {
    this.idProducto = idProducto || `PROD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.codigo = typeof codigo === 'string' ? codigo.trim() : '';
    this.nombre = typeof nombre === 'string' ? nombre.trim() : '';
    this.cantidadStock = Number(cantidadStock);
    this.stockMinimo = Number(stockMinimo);
  }

  /**
   * Valida que los atributos obligatorios y numéricos del producto sean válidos.
   * @returns {boolean} True si los datos cumplen las reglas de integridad.
   */
  validarDatos() {
    const codigoValido = typeof this.codigo === 'string' && this.codigo.trim().length > 0;
    const nombreValido = typeof this.nombre === 'string' && this.nombre.trim().length > 0;
    const stockValido =
      typeof this.cantidadStock === 'number' &&
      Number.isFinite(this.cantidadStock) &&
      this.cantidadStock >= 0;
    const minimoValido =
      typeof this.stockMinimo === 'number' &&
      Number.isFinite(this.stockMinimo) &&
      this.stockMinimo >= 0;

    return codigoValido && nombreValido && stockValido && minimoValido;
  }

  /**
   * Determina si el stock actual está en o por debajo del mínimo configurado (RF4).
   * @returns {boolean}
   */
  estaBajoMinimo() {
    return this.cantidadStock <= this.stockMinimo;
  }

  /**
   * Ajusta el stock actual aplicando un delta positivo o negativo.
   * @param {number} delta
   * @returns {number} Nuevo stock resultante.
   */
  ajustarCantidad(delta) {
    if (typeof delta !== 'number' || !Number.isFinite(delta)) {
      throw new Error('Delta de stock inválido.');
    }
    const nuevoStock = this.cantidadStock + delta;
    if (nuevoStock < 0) {
      throw new Error('Stock insuficiente: no puede ser negativo.');
    }
    this.cantidadStock = nuevoStock;
    return this.cantidadStock;
  }
}

