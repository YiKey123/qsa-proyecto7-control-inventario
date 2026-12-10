import { AlertaStock } from './AlertaStock.js';

const ALERTS_STORAGE_KEY = 'qsa_p7_inventario_alertas_v1';

function buildAlertMessage(producto) {
  const stock = Number(producto?.cantidadStock ?? 0);
  const minimo = Number(producto?.stockMinimo ?? 0);
  const nombre = String(producto?.nombre ?? 'Producto');
  const codigo = producto?.codigo ? ` (${producto.codigo})` : '';
  if (stock === 0) {
    return `Stock agotado para ${nombre}${codigo}: 0 / mín. ${minimo}`;
  }
  return `Stock bajo mínimo para ${nombre}${codigo}: ${stock} / mín. ${minimo}`;
}

export class GestorAlertas {
  constructor(initialAlerts = null) {
    this._memoryAlerts = Array.isArray(initialAlerts) ? [...initialAlerts] : null;
    this.alertasActivas = this._loadAlerts();
    this._saveAlerts();
  }

  _hasBrowserStorage() {
    return (
      this._memoryAlerts === null &&
      typeof globalThis !== 'undefined' &&
      typeof globalThis.localStorage !== 'undefined'
    );
  }

  _loadAlerts() {
    if (this._memoryAlerts !== null) {
      return this._memoryAlerts.map((a) => this._hydrateAlert(a));
    }
    if (!this._hasBrowserStorage()) {
      return [];
    }
    try {
      const raw = globalThis.localStorage.getItem(ALERTS_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.map((a) => this._hydrateAlert(a));
    } catch {
      return [];
    }
  }

  _hydrateAlert(data) {
    const item = data && typeof data === 'object' ? data : {};
    const severidad = item.nivelSeveridad === 'CRITICO' ? 'CRITICO' : 'ADVERTENCIA';
    const mensajeFallback =
      item.mensaje && String(item.mensaje).trim().length > 0
        ? String(item.mensaje).trim()
        : `Producto #${item.idProducto ?? '?'} por debajo o en el stock mínimo`;

    return new AlertaStock({
      idAlerta: item.idAlerta || undefined,
      idProducto: Number(item.idProducto) || 0,
      mensaje: mensajeFallback,
      nivelSeveridad: severidad,
      resuelta: Boolean(item.resuelta)
    });
  }

  _saveAlerts() {
    const plain = this.alertasActivas.map((a) => ({
      idAlerta: a.idAlerta,
      idProducto: a.idProducto,
      mensaje: a.mensaje,
      nivelSeveridad: a.nivelSeveridad,
      resuelta: Boolean(a.resuelta)
    }));

    if (this._memoryAlerts !== null) {
      this._memoryAlerts = plain;
      return;
    }
    if (!this._hasBrowserStorage()) {
      return;
    }
    try {
      globalThis.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(plain));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }

  verificarStockMinimo(producto) {
    if (
      !producto ||
      typeof producto.cantidadStock !== 'number' ||
      typeof producto.stockMinimo !== 'number' ||
      Number.isNaN(producto.cantidadStock) ||
      Number.isNaN(producto.stockMinimo) ||
      producto.stockMinimo < 0
    ) {
      return false;
    }

    if (producto.cantidadStock <= producto.stockMinimo) {
      const alertaExistente = this.alertasActivas.find(
        (a) => Number(a.idProducto) === Number(producto.idProducto) && !a.resuelta
      );

      if (!alertaExistente) {
        this.emitirAlerta(producto);
      } else {
        alertaExistente.nivelSeveridad =
          producto.cantidadStock === 0 ? 'CRITICO' : 'ADVERTENCIA';
        alertaExistente.mensaje = buildAlertMessage(producto);
        this._saveAlerts();
      }
      return true;
    }

    this.resolverAlertaSiExiste(producto.idProducto);
    return false;
  }

  emitirAlerta(producto) {
    const nuevaAlerta = new AlertaStock({
      idProducto: producto.idProducto,
      mensaje: buildAlertMessage(producto),
      nivelSeveridad: producto.cantidadStock === 0 ? 'CRITICO' : 'ADVERTENCIA',
      resuelta: false
    });
    this.alertasActivas.push(nuevaAlerta);
    this._saveAlerts();
    return nuevaAlerta;
  }

  resolverAlertaSiExiste(idProducto) {
    const targetId = Number(idProducto);
    let changed = false;
    for (const alerta of this.alertasActivas) {
      if (Number(alerta.idProducto) === targetId && !alerta.resuelta) {
        alerta.marcarResuelta();
        changed = true;
      }
    }
    if (changed) {
      this._saveAlerts();
    }
  }

  eliminarAlertasDeProducto(idProducto) {
    const targetId = Number(idProducto);
    const prevLen = this.alertasActivas.length;
    this.alertasActivas = this.alertasActivas.filter(
      (a) => Number(a.idProducto) !== targetId
    );
    if (this.alertasActivas.length !== prevLen) {
      this._saveAlerts();
    }
  }

  listarAlertas() {
    return this.alertasActivas.filter((a) => !a.resuelta);
  }
}
