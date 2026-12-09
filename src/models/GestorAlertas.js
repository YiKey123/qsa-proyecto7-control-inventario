import { AlertaStock } from './AlertaStock.js';

/**
 * CL-07: Gestor encargado de evaluar, emitir y listar alertas de stock mínimo (RF4).
 */
export class GestorAlertas {
  constructor() {
    /** @type {AlertaStock[]} */
    this.alertasActivas = [];
  }

  /**
   * Evalúa si el producto está en o bajo su stock mínimo.
   * Complejidad Ciclomática de McCabe V(G) = 4 (exactamente 3 estructuras if).
   * @param {import('./Producto.js').Producto} producto
   * @returns {boolean} True si existe alerta activa para el producto; false en caso contrario.
   */
  verificarStockMinimo(producto) {
    if (!producto || typeof producto.stockMinimo !== 'number' || producto.stockMinimo < 0) {
      return false;
    }

    if (producto.cantidadStock <= producto.stockMinimo) {
      const alertaExistente = this.alertasActivas.find(
        (alerta) => alerta.idProducto === producto.idProducto && !alerta.resuelta
      );

      if (!alertaExistente) {
        this.emitirAlerta(producto);
      } else {
        alertaExistente.crearAlerta(producto);
      }
      return true;
    } else {
      this.alertasActivas
        .filter((alerta) => alerta.idProducto === producto.idProducto && !alerta.resuelta)
        .forEach((alerta) => alerta.marcarResuelta());
      return false;
    }
  }

  /**
   * Emite una nueva alerta de stock mínimo y la registra en alertasActivas.
   * @param {import('./Producto.js').Producto} producto
   * @returns {AlertaStock}
   */
  emitirAlerta(producto) {
    const alerta = new AlertaStock().crearAlerta(producto);
    this.alertasActivas.push(alerta);
    return alerta;
  }

  /**
   * Lista todas las alertas activas (no resueltas).
   * @returns {AlertaStock[]}
   */
  listarAlertas() {
    return this.alertasActivas.filter((alerta) => !alerta.resuelta);
  }
}

