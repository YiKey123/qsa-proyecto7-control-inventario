import { Producto } from './Producto.js';
import { MovimientoStock } from './MovimientoStock.js';

const MOVEMENTS_STORAGE_KEY = 'qsa_p7_inventario_movimientos_v1';

export class InventarioController {
  constructor(repositorio, gestorAlertas, initialMovements = null) {
    this.repositorio = repositorio;
    this.gestorAlertas = gestorAlertas;
    this._memoryMovements = Array.isArray(initialMovements) ? [...initialMovements] : null;
    this.movimientos = this._loadMovements();
  }

  _hasBrowserStorage() {
    return (
      this._memoryMovements === null &&
      typeof globalThis !== 'undefined' &&
      typeof globalThis.localStorage !== 'undefined'
    );
  }

  _loadMovements() {
    if (this._memoryMovements !== null) {
      return [...this._memoryMovements];
    }
    if (!this._hasBrowserStorage()) {
      return [];
    }
    try {
      const raw = globalThis.localStorage.getItem(MOVEMENTS_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  _saveMovements() {
    if (this._memoryMovements !== null) {
      this._memoryMovements = [...this.movimientos];
      return;
    }
    if (!this._hasBrowserStorage()) {
      return;
    }
    try {
      globalThis.localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(this.movimientos));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  registrarProducto(datos) {
    if (!datos || typeof datos !== 'object') {
      return { ok: false, mensaje: 'Datos de producto inválidos' };
    }

    const codigoRaw = String(datos.codigo ?? '').trim();
    const nombreRaw = String(datos.nombre ?? '').trim();

    if (!codigoRaw || !nombreRaw) {
      return {
        ok: false,
        mensaje: 'Debe ingresar un código y un nombre válidos para el producto'
      };
    }

    if (/[<>]/.test(codigoRaw) || /[<>]/.test(nombreRaw)) {
      return {
        ok: false,
        mensaje: 'Código o nombre contienen caracteres no permitidos (< o >)'
      };
    }

    const rawStock = datos.cantidadStock ?? datos.cantidadInicial ?? 0;
    const rawMinimo = datos.stockMinimo ?? 0;
    const cantidadInicial = rawStock === '' ? NaN : Number(rawStock);
    const stockMinimo = rawMinimo === '' ? NaN : Number(rawMinimo);

    if (
      !Number.isFinite(cantidadInicial) ||
      !Number.isInteger(cantidadInicial) ||
      cantidadInicial < 0
    ) {
      return {
        ok: false,
        mensaje: 'El stock inicial debe ser un número entero mayor o igual a 0'
      };
    }

    if (
      !Number.isFinite(stockMinimo) ||
      !Number.isInteger(stockMinimo) ||
      stockMinimo < 0
    ) {
      return {
        ok: false,
        mensaje: 'El stock mínimo debe ser un número entero mayor o igual a 0'
      };
    }

    const producto = new Producto(
      datos.idProducto ?? 0,
      codigoRaw,
      nombreRaw,
      cantidadInicial,
      stockMinimo
    );

    if (!producto.validarDatos()) {
      return {
        ok: false,
        mensaje: 'Datos de producto inválidos'
      };
    }

    const guardado = this.repositorio.guardarProducto(producto);
    if (!guardado) {
      return {
        ok: false,
        mensaje: 'Ya existe un producto con ese código o hubo un error al guardar'
      };
    }

    const alertaActivada = this.gestorAlertas.verificarStockMinimo(producto);
    return {
      ok: true,
      mensaje: alertaActivada
        ? 'Producto registrado con alerta de stock mínimo'
        : 'Producto registrado correctamente',
      producto,
      alertaActivada
    };
  }

  actualizarStock(idProducto, delta) {
    const variacion = Number(delta);
    const producto = this.repositorio.buscarPorId(idProducto);

    if (!producto || !Number.isFinite(variacion) || variacion === 0) {
      return {
        ok: false,
        mensaje: 'Producto inválido o variación nula'
      };
    }

    const nuevoStock = Number(producto.cantidadStock) + variacion;

    if (nuevoStock < 0) {
      return {
        ok: false,
        mensaje: 'Stock insuficiente para realizar el egreso'
      };
    }

    const actualizado = this.repositorio.actualizarExistenciaBD(producto.idProducto, nuevoStock);
    if (!actualizado) {
      return {
        ok: false,
        mensaje: 'Error al persistir la actualización de stock'
      };
    }

    const tipoMovimiento = variacion > 0 ? 'ENTRADA' : 'SALIDA';
    const movimiento = new MovimientoStock(
      this.movimientos.length + 1,
      producto.idProducto,
      tipoMovimiento,
      Math.abs(variacion),
      new Date().toISOString()
    );
    this.movimientos.push({
      idMovimiento: movimiento.idMovimiento,
      idProducto: movimiento.idProducto,
      codigoProducto: producto.codigo,
      nombreProducto: producto.nombre,
      tipoMovimiento: movimiento.tipoMovimiento,
      cantidad: movimiento.cantidad,
      stockResultante: nuevoStock,
      fechaHora: movimiento.fechaHora
    });
    this._saveMovements();

    const productoActualizado = new Producto(
      producto.idProducto,
      producto.codigo,
      producto.nombre,
      nuevoStock,
      producto.stockMinimo
    );

    const alertaDisparada = this.gestorAlertas.verificarStockMinimo(productoActualizado);
    const alertas = this.gestorAlertas.listarAlertas();
    const alertaActiva = alertaDisparada
      ? alertas.find((a) => Number(a.idProducto) === Number(producto.idProducto)) ?? null
      : null;

    if (alertaDisparada) {
      return {
        ok: true,
        mensaje: 'Stock actualizado con alerta de mínimo',
        alerta: alertaActiva,
        producto: productoActualizado
      };
    }

    return {
      ok: true,
      mensaje: 'Stock actualizado correctamente',
      alerta: null,
      producto: productoActualizado
    };
  }

  eliminarProducto(idProducto) {
    const producto = this.repositorio.buscarPorId(idProducto);
    if (!producto) {
      return {
        ok: false,
        mensaje: 'El producto seleccionado no existe'
      };
    }

    const eliminado = this.repositorio.eliminarProductoBD(producto.idProducto);
    if (!eliminado) {
      return {
        ok: false,
        mensaje: 'No se pudo eliminar el producto del almacenamiento'
      };
    }

    if (typeof this.gestorAlertas.eliminarAlertasDeProducto === 'function') {
      this.gestorAlertas.eliminarAlertasDeProducto(producto.idProducto);
    } else {
      this.gestorAlertas.resolverAlertaSiExiste(producto.idProducto);
    }

    return {
      ok: true,
      mensaje: `Producto "${producto.codigo} · ${producto.nombre}" eliminado correctamente`,
      producto
    };
  }

  consultarExistencias(filtro = '') {
    return this.repositorio.obtenerProductos(filtro);
  }

  obtenerMovimientos() {
    return [...this.movimientos];
  }
}
