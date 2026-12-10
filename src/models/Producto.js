export class Producto {
  constructor(idProducto, codigo, nombre, cantidadStock = 0, stockMinimo = 0) {
    this.idProducto = Number(idProducto) || 0;
    this.codigo = String(codigo ?? '').trim();
    this.nombre = String(nombre ?? '').trim();
    this.cantidadStock = Number(cantidadStock);
    this.stockMinimo = Number(stockMinimo);
  }

  validarDatos() {
    const codigoValido =
      typeof this.codigo === 'string' &&
      this.codigo.trim().length > 0 &&
      !/[<>]/.test(this.codigo);

    const nombreValido =
      typeof this.nombre === 'string' &&
      this.nombre.trim().length > 0 &&
      !/[<>]/.test(this.nombre);

    const stockValido =
      typeof this.cantidadStock === 'number' &&
      Number.isFinite(this.cantidadStock) &&
      Number.isInteger(this.cantidadStock) &&
      this.cantidadStock >= 0;

    const minimoValido =
      typeof this.stockMinimo === 'number' &&
      Number.isFinite(this.stockMinimo) &&
      Number.isInteger(this.stockMinimo) &&
      this.stockMinimo >= 0;

    return codigoValido && nombreValido && stockValido && minimoValido;
  }

  estaBajoMinimo() {
    return this.cantidadStock <= this.stockMinimo;
  }

  ajustarCantidad(delta) {
    const variacion = Number(delta);
    if (!Number.isFinite(variacion) || !Number.isInteger(variacion)) {
      return false;
    }
    const resultado = this.cantidadStock + variacion;
    if (resultado < 0) {
      return false;
    }
    this.cantidadStock = resultado;
    return true;
  }
}
