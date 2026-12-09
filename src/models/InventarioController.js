import { Producto } from './Producto.js';
import { RepositorioInventario } from './RepositorioInventario.js';
import { MovimientoStock } from './MovimientoStock.js';
import { GestorAlertas } from './GestorAlertas.js';

/**
 * CL-03: Controlador principal de inventario que coordina RF1-RF4 y mide tiempos (RNF2).
 */
export class InventarioController {
  /**
   * @param {RepositorioInventario} [repositorio]
   * @param {GestorAlertas} [gestorAlertas]
   */
  constructor(
    repositorio = new RepositorioInventario(),
    gestorAlertas = new GestorAlertas()
  ) {
    this.repositorio = repositorio;
    this.gestorAlertas = gestorAlertas;

    this.repositorio.obtenerProductos().forEach((producto) => {
      this.gestorAlertas.verificarStockMinimo(producto);
    });
  }

  /**
   * Registra un nuevo producto en el inventario (RF1) y evalúa alerta inicial (RF4).
   * @param {Object} datos
   * @param {string} [datos.idProducto]
   * @param {string} datos.codigo
   * @param {string} datos.nombre
   * @param {number} [datos.cantidadStock]
   * @param {number} [datos.stockInicial]
   * @param {number} datos.stockMinimo
   * @returns {{exito: boolean, producto?: Producto, alertaActiva?: boolean, mensaje: string, tiempoMs: number}}
   */
  registrarProducto(datos = {}) {
    const inicio = performance.now();
    const stock = datos.cantidadStock !== undefined ? datos.cantidadStock : datos.stockInicial;

    const producto = new Producto({
      idProducto: datos.idProducto,
      codigo: datos.codigo,
      nombre: datos.nombre,
      cantidadStock: stock,
      stockMinimo: datos.stockMinimo
    });

    if (!producto.validarDatos()) {
      return {
        exito: false,
        mensaje: 'Datos inválidos: verifique código, nombre, stock inicial (>= 0) y stock mínimo (>= 0).',
        tiempoMs: Number((performance.now() - inicio).toFixed(2))
      };
    }

    const resultadoGuardado = this.repositorio.guardarProducto(producto);
    if (!resultadoGuardado.exito) {
      return {
        exito: false,
        mensaje: resultadoGuardado.mensaje || 'No se pudo guardar el producto.',
        tiempoMs: Number((performance.now() - inicio).toFixed(2))
      };
    }

    const alertaActiva = this.gestorAlertas.verificarStockMinimo(producto);

    return {
      exito: true,
      producto,
      alertaActiva,
      mensaje: alertaActiva
        ? 'Producto registrado con alerta de stock mínimo activa.'
        : 'Producto registrado correctamente.',
      tiempoMs: Number((performance.now() - inicio).toFixed(2))
    };
  }

  /**
   * Actualiza el stock de un producto con entradas (delta > 0) o salidas (delta < 0) (RF2).
   * Complejidad Ciclomática de McCabe V(G) = 4 (exactamente 3 estructuras if).
   * @param {string} idProducto
   * @param {number} delta
   * @returns {{exito: boolean, producto?: Producto, movimiento?: Object, alertaActiva?: boolean, mensaje: string, tiempoMs: number}}
   */
  actualizarStock(idProducto, delta) {
    const inicio = performance.now();
    const producto = this.repositorio
      .obtenerProductos()
      .find((item) => item.idProducto === idProducto);

    if (!producto || typeof delta !== 'number' || !Number.isFinite(delta) || delta === 0) {
      return {
        exito: false,
        mensaje: 'Error de validación: producto no encontrado o movimiento igual a cero.',
        tiempoMs: Number((performance.now() - inicio).toFixed(2))
      };
    }

    const movimiento = MovimientoStock.desdeDelta(delta);
    const nuevoStock = movimiento.calcularNuevoStock(producto.cantidadStock);

    if (nuevoStock < 0) {
      return {
        exito: false,
        mensaje: 'Stock insuficiente: la operación produciría un stock negativo.',
        tiempoMs: Number((performance.now() - inicio).toFixed(2))
      };
    }

    const productoActualizado = this.repositorio.actualizarExistenciaBD(idProducto, nuevoStock);
    const registroMovimiento = movimiento.registrarMovimiento();

    if (nuevoStock <= productoActualizado.stockMinimo) {
      this.gestorAlertas.verificarStockMinimo(productoActualizado);
      return {
        exito: true,
        producto: productoActualizado,
        movimiento: registroMovimiento,
        alertaActiva: true,
        mensaje: 'Stock actualizado. Alerta de stock mínimo activa.',
        tiempoMs: Number((performance.now() - inicio).toFixed(2))
      };
    } else {
      this.gestorAlertas.verificarStockMinimo(productoActualizado);
      return {
        exito: true,
        producto: productoActualizado,
        movimiento: registroMovimiento,
        alertaActiva: false,
        mensaje: 'Stock actualizado correctamente.',
        tiempoMs: Number((performance.now() - inicio).toFixed(2))
      };
    }
  }

  /**
   * Consulta el listado general de existencias o filtrado por código/nombre (RF3).
   * @param {string} [filtro]
   * @returns {{exito: boolean, productos: Producto[], total: number, tiempoMs: number}}
   */
  consultarExistencias(filtro = '') {
    const inicio = performance.now();
    const productos = this.repositorio.obtenerProductos(filtro);
    return {
      exito: true,
      productos,
      total: productos.length,
      tiempoMs: Number((performance.now() - inicio).toFixed(2))
    };
  }
}

