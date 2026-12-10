/**
 * CL-06: Alerta de stock mínimo
 * asociada a un producto.
 */

export class AlertaStock {
  /**
   * @param {Object} [datos]
   * @param {string} [datos.idAlerta]
   * @param {string} [datos.idProducto]
   * @param {string} [datos.mensaje]
   * @param {'CRITICO'|'ADVERTENCIA'} [datos.nivelSeveridad]
   * @param {boolean} [datos.resuelta]
   */
  constructor({
    idAlerta = '',
    idProducto = '',
    mensaje = '',
    nivelSeveridad = 'ADVERTENCIA',
    resuelta = false
  } = {}) {
    this.idAlerta =
      idAlerta || `ALR-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.idProducto = idProducto;
    this.mensaje = mensaje;
    this.nivelSeveridad = nivelSeveridad;
    this.resuelta = Boolean(resuelta);
  }

  /**
   * Inicializa o actualiza los
   * datos de alerta para un producto
   * bajo stock mínimo.
   * @param {import('./Producto.js').Producto} producto
   * @returns {AlertaStock}
   */
  crearAlerta(producto) {
    this.idProducto = producto.idProducto;
    this.resuelta = false;

    if (producto.cantidadStock === 0) {
      this.nivelSeveridad = 'CRITICO';
      this.mensaje = `Stock agotado para ${producto.nombre} (${producto.codigo}): 0 / mín. ${producto.stockMinimo}`;
    } else {
      this.nivelSeveridad = 'ADVERTENCIA';
      this.mensaje = `Stock bajo mínimo para ${producto.nombre} (${producto.codigo}): ${producto.cantidadStock} / mín. ${producto.stockMinimo}`;
    }

    return this;
  }

  /**
   * Marca la alerta como
   * resuelta cuando el stock supera
   * el mínimo.
   * @returns {AlertaStock}
   */
  marcarResuelta() {
    this.resuelta = true;
    return this;
  }

  /**
   * Retorna el mensaje
   * descriptivo de la alerta.
   * @returns {string}
   */
  obtenerMensaje() {
    return this.mensaje;
  }
}
