const STORAGE_KEY = 'qsa_p7_inventario_productos_v1';

export class RepositorioInventario {
  constructor(initialStorage = null) {
    this.conexionActiva = true;
    this.timeoutSegundos = 3;
    this._memoryStore = Array.isArray(initialStorage) ? [...initialStorage] : null;
    this._ensureInitialized();
  }

  _hasBrowserStorage() {
    return (
      this._memoryStore === null &&
      typeof globalThis !== 'undefined' &&
      typeof globalThis.localStorage !== 'undefined'
    );
  }

  _ensureInitialized() {
    if (this._memoryStore !== null) {
      return;
    }
    if (!this._hasBrowserStorage()) {
      this._memoryStore = [];
      return;
    }
    try {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
        return;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
      }
    } catch {
      this.conexionActiva = false;
    }
  }

  _readAll() {
    this._ensureInitialized();
    if (this._memoryStore !== null) {
      return this._memoryStore.map((item) => ({ ...item }));
    }
    if (!this._hasBrowserStorage()) {
      return [];
    }
    try {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) {
        return [];
      }
      this.conexionActiva = true;
      return parsed.filter(
        (p) =>
          p &&
          typeof p.codigo === 'string' &&
          typeof p.nombre === 'string' &&
          Number.isFinite(Number(p.cantidadStock)) &&
          Number.isFinite(Number(p.stockMinimo))
      );
    } catch {
      this.conexionActiva = false;
      return [];
    }
  }

  _writeAll(productos) {
    if (!Array.isArray(productos)) {
      return false;
    }
    const sanitized = productos.map((p, idx) => ({
      idProducto: Number(p.idProducto) || idx + 1,
      codigo: String(p.codigo).trim(),
      nombre: String(p.nombre).trim(),
      cantidadStock: Number(p.cantidadStock),
      stockMinimo: Number(p.stockMinimo)
    }));

    if (this._memoryStore !== null) {
      this._memoryStore = sanitized;
      return true;
    }
    if (!this._hasBrowserStorage()) {
      return false;
    }
    try {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      this.conexionActiva = true;
      return true;
    } catch {
      this.conexionActiva = false;
      return false;
    }
  }

  guardarProducto(producto) {
    if (!producto || typeof producto.validarDatos !== 'function' || !producto.validarDatos()) {
      return false;
    }
    const productos = this._readAll();
    const codigoNorm = String(producto.codigo).trim().toUpperCase();
    const duplicado = productos.some(
      (p) => String(p.codigo).trim().toUpperCase() === codigoNorm
    );
    if (duplicado) {
      return false;
    }

    const maxId = productos.reduce((acc, p) => Math.max(acc, Number(p.idProducto) || 0), 0);
    const idAsignado =
      Number(producto.idProducto) > 0 &&
      !productos.some((p) => Number(p.idProducto) === Number(producto.idProducto))
        ? Number(producto.idProducto)
        : maxId + 1;

    if (typeof producto === 'object') {
      producto.idProducto = idAsignado;
    }

    productos.push({
      idProducto: idAsignado,
      codigo: String(producto.codigo).trim(),
      nombre: String(producto.nombre).trim(),
      cantidadStock: Number(producto.cantidadStock),
      stockMinimo: Number(producto.stockMinimo)
    });

    return this._writeAll(productos);
  }

  buscarPorId(idProducto) {
    const targetId = Number(idProducto);
    const productos = this._readAll();
    const found = productos.find((p) => Number(p.idProducto) === targetId);
    return found ? { ...found } : null;
  }

  actualizarExistenciaBD(idProducto, nuevaCantidad) {
    const cant = Number(nuevaCantidad);
    if (!Number.isFinite(cant) || cant < 0) {
      return false;
    }
    const targetId = Number(idProducto);
    const productos = this._readAll();
    const idx = productos.findIndex((p) => Number(p.idProducto) === targetId);
    if (idx === -1) {
      return false;
    }
    productos[idx].cantidadStock = cant;
    return this._writeAll(productos);
  }

  eliminarProductoBD(idProducto) {
    const targetId = Number(idProducto);
    if (!Number.isFinite(targetId) || targetId <= 0) {
      return false;
    }
    const productos = this._readAll();
    const filtrados = productos.filter((p) => Number(p.idProducto) !== targetId);
    if (filtrados.length === productos.length) {
      return false;
    }
    return this._writeAll(filtrados);
  }

  obtenerProductos(filtro = '') {
    const productos = this._readAll();
    const q = String(filtro ?? '').trim().toLowerCase();
    if (!q) {
      return productos;
    }
    return productos.filter(
      (p) =>
        String(p.codigo).toLowerCase().includes(q) ||
        String(p.nombre).toLowerCase().includes(q)
    );
  }

  limpiarTodo() {
    return this._writeAll([]);
  }
}
