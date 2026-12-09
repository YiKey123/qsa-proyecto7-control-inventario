import { Producto } from './Producto.js';

const STORAGE_KEY = 'qsa_control_inventario_productos_v1';

/**
 * CL-04: Repositorio de persistencia confiable (RNF1).
 * Usa localStorage en navegador (cuando existe window) y almacenamiento en memoria como fallback en Node.
 */
export class RepositorioInventario {
  /**
   * @param {Object} [opciones]
   * @param {number} [opciones.timeoutSegundos]
   * @param {string} [opciones.storageKey]
   */
  constructor({ timeoutSegundos = 3, storageKey = STORAGE_KEY } = {}) {
    this.conexionActiva = true;
    this.timeoutSegundos = timeoutSegundos;
    this.storageKey = storageKey;
    this.usaLocalStorage =
      typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    this.memoriaJson = '[]';
    this.integridadValida = true;
  }

  /**
   * Valida la integridad de la estructura JSON deserializada (RNF1).
   * @param {unknown} datos
   * @returns {boolean}
   */
  _validarIntegridadArray(datos) {
    if (!Array.isArray(datos)) {
      return false;
    }
    return datos.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.idProducto === 'string' &&
        typeof item.codigo === 'string' &&
        typeof item.nombre === 'string' &&
        typeof item.cantidadStock === 'number' &&
        Number.isFinite(item.cantidadStock) &&
        item.cantidadStock >= 0 &&
        typeof item.stockMinimo === 'number' &&
        Number.isFinite(item.stockMinimo) &&
        item.stockMinimo >= 0
    );
  }

  /**
   * Lee y valida los registros desde localStorage o memoria.
   * @returns {Producto[]}
   */
  _leerRegistros() {
    const raw = this.usaLocalStorage
      ? window.localStorage.getItem(this.storageKey) ?? '[]'
      : this.memoriaJson;

    try {
      const parsed = JSON.parse(raw);
      if (!this._validarIntegridadArray(parsed)) {
        this.integridadValida = false;
        this._escribirRegistros([]);
        return [];
      }
      this.integridadValida = true;
      return parsed.map((item) => new Producto(item));
    } catch {
      this.integridadValida = false;
      this._escribirRegistros([]);
      return [];
    }
  }

  /**
   * Serializa y persiste la lista de productos validando JSON (RNF1).
   * @param {Producto[]} productos
   */
  _escribirRegistros(productos) {
    const plano = productos.map((p) => ({
      idProducto: p.idProducto,
      codigo: p.codigo,
      nombre: p.nombre,
      cantidadStock: p.cantidadStock,
      stockMinimo: p.stockMinimo
    }));
    const json = JSON.stringify(plano);

    if (this.usaLocalStorage) {
      window.localStorage.setItem(this.storageKey, json);
    } else {
      this.memoriaJson = json;
    }
    this.conexionActiva = true;
  }

  /**
   * Guarda un nuevo producto validando datos y unicidad de código (RF1).
   * @param {Producto} producto
   * @returns {{exito: boolean, producto?: Producto, mensaje?: string}}
   */
  guardarProducto(producto) {
    if (!(producto instanceof Producto) || !producto.validarDatos()) {
      return {
        exito: false,
        mensaje: 'Los datos del producto no cumplen las validaciones requeridas.'
      };
    }

    const productos = this._leerRegistros();
    const codigoNormalizado = producto.codigo.trim().toLowerCase();
    const duplicado = productos.some(
      (item) => item.codigo.trim().toLowerCase() === codigoNormalizado
    );

    if (duplicado) {
      return {
        exito: false,
        mensaje: `Ya existe un producto registrado con el código "${producto.codigo}".`
      };
    }

    productos.push(producto);
    this._escribirRegistros(productos);

    return {
      exito: true,
      producto
    };
  }

  /**
   * Actualiza la cantidad en stock de un producto existente (RF2).
   * @param {string} idProducto
   * @param {number} nuevaCantidad
   * @returns {Producto|null}
   */
  actualizarExistenciaBD(idProducto, nuevaCantidad) {
    if (typeof nuevaCantidad !== 'number' || !Number.isFinite(nuevaCantidad) || nuevaCantidad < 0) {
      return null;
    }

    const productos = this._leerRegistros();
    const indice = productos.findIndex((item) => item.idProducto === idProducto);
    if (indice === -1) {
      return null;
    }

    productos[indice].cantidadStock = nuevaCantidad;
    this._escribirRegistros(productos);
    return productos[indice];
  }

  /**
   * Obtiene los productos registrados, con filtro opcional por código o nombre (RF3).
   * @param {string} [filtro]
   * @returns {Producto[]}
   */
  obtenerProductos(filtro = '') {
    const productos = this._leerRegistros();
    const termino = typeof filtro === 'string' ? filtro.trim().toLowerCase() : '';

    if (!termino) {
      return productos;
    }

    return productos.filter(
      (producto) =>
        producto.codigo.toLowerCase().includes(termino) ||
        producto.nombre.toLowerCase().includes(termino)
    );
  }
}

