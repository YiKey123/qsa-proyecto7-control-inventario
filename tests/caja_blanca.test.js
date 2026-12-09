import test from 'node:test';
import assert from 'node:assert/strict';
import { InventarioController } from '../src/models/InventarioController.js';
import { GestorAlertas } from '../src/models/GestorAlertas.js';
import { Producto } from '../src/models/Producto.js';

test('CB-01: actualizarStock Camino 1 - Decisión 1 verdadera (producto inexistente o delta === 0)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'CB-10',
    nombre: 'Router Dual Band',
    cantidadStock: 10,
    stockMinimo: 3
  });

  const sinProducto = controller.actualizarStock('ID-INEXISTENTE', 5);
  const deltaCero = controller.actualizarStock(registro.producto.idProducto, 0);

  assert.equal(sinProducto.exito, false);
  assert.equal(deltaCero.exito, false);
});

test('CB-02: actualizarStock Camino 2 - Decisión 2 verdadera (nuevoStock < 0)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'CB-20',
    nombre: 'Switch 8 Puertos',
    cantidadStock: 3,
    stockMinimo: 1
  });

  const resultado = controller.actualizarStock(registro.producto.idProducto, -5);
  const productos = controller.repositorio.obtenerProductos('CB-20');

  assert.equal(resultado.exito, false);
  assert.equal(productos[0].cantidadStock, 3);
});

test('CB-03: actualizarStock Camino 3 - Decisión 3 verdadera (nuevoStock <= stockMinimo dispara alerta)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'CB-30',
    nombre: 'Memoria RAM 16GB',
    cantidadStock: 10,
    stockMinimo: 4
  });

  const resultado = controller.actualizarStock(registro.producto.idProducto, -6);

  assert.equal(resultado.exito, true);
  assert.equal(resultado.alertaActiva, true);
  assert.equal(resultado.movimiento.tipoMovimiento, 'EGRESO');
  assert.equal(controller.gestorAlertas.listarAlertas().length, 1);
});

test('CB-04: actualizarStock Camino 4 - Decisión 3 falsa (nuevoStock > stockMinimo confirma sin alerta)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'CB-40',
    nombre: 'Fuente 650W',
    cantidadStock: 6,
    stockMinimo: 3
  });

  const resultado = controller.actualizarStock(registro.producto.idProducto, 4);

  assert.equal(resultado.exito, true);
  assert.equal(resultado.producto.cantidadStock, 10);
  assert.equal(resultado.alertaActiva, false);
  assert.equal(resultado.movimiento.tipoMovimiento, 'INGRESO');
  assert.equal(controller.gestorAlertas.listarAlertas().length, 0);
});

test('CB-05: verificarStockMinimo - caminos de entrada inválida, emisión y actualización de alerta', () => {
  const gestor = new GestorAlertas();

  assert.equal(gestor.verificarStockMinimo(null), false);
  assert.equal(
    gestor.verificarStockMinimo(
      new Producto({ idProducto: 'P-INV', codigo: 'X', nombre: 'Inv', cantidadStock: 1, stockMinimo: -1 })
    ),
    false
  );

  const producto = new Producto({
    idProducto: 'P-ALR',
    codigo: 'CB-50',
    nombre: 'Webcam HD',
    cantidadStock: 3,
    stockMinimo: 5
  });

  const primeraEval = gestor.verificarStockMinimo(producto);
  assert.equal(primeraEval, true);
  assert.equal(gestor.listarAlertas().length, 1);

  producto.cantidadStock = 0;
  const segundaEval = gestor.verificarStockMinimo(producto);
  assert.equal(segundaEval, true);
  assert.equal(gestor.listarAlertas().length, 1);
  assert.equal(gestor.listarAlertas()[0].nivelSeveridad, 'CRITICO');
});

test('CB-06: verificarStockMinimo - camino de resolución de alerta cuando stock supera el mínimo', () => {
  const gestor = new GestorAlertas();
  const producto = new Producto({
    idProducto: 'P-RES',
    codigo: 'CB-60',
    nombre: 'Audífonos USB',
    cantidadStock: 2,
    stockMinimo: 4
  });

  assert.equal(gestor.verificarStockMinimo(producto), true);
  const alertaEmitida = gestor.listarAlertas()[0];
  assert.equal(alertaEmitida.resuelta, false);

  producto.cantidadStock = 8;
  const resultado = gestor.verificarStockMinimo(producto);

  assert.equal(resultado, false);
  assert.equal(alertaEmitida.resuelta, true);
  assert.equal(gestor.listarAlertas().length, 0);
});

