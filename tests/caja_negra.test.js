import test from 'node:test';
import assert from 'node:assert/strict';
import { InventarioController } from '../src/models/InventarioController.js';

test('CN-01: Registro válido de producto (partición equivalente válida, RF1 + RNF1)', () => {
  const controller = new InventarioController();
  const resultado = controller.registrarProducto({
    codigo: 'P-100',
    nombre: 'Mouse Óptico',
    cantidadStock: 15,
    stockMinimo: 5
  });

  assert.equal(resultado.exito, true);
  assert.equal(resultado.producto.codigo, 'P-100');
  assert.equal(resultado.producto.cantidadStock, 15);
  assert.equal(controller.repositorio.integridadValida, true);
  assert.ok(resultado.tiempoMs < 3000);
});

test('CN-02: Registro inválido de producto (partición equivalente inválida, RF1)', () => {
  const controller = new InventarioController();
  const resultado = controller.registrarProducto({
    codigo: '   ',
    nombre: '',
    cantidadStock: -3,
    stockMinimo: 2
  });

  assert.equal(resultado.exito, false);
  assert.equal(controller.consultarExistencias().productos.length, 0);
});

test('CN-03: Valor límite permitido en actualización de stock igual a 0 (RF2)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'P-200',
    nombre: 'Cable HDMI',
    cantidadStock: 4,
    stockMinimo: 2
  });

  const actualizacion = controller.actualizarStock(registro.producto.idProducto, -4);

  assert.equal(actualizacion.exito, true);
  assert.equal(actualizacion.producto.cantidadStock, 0);
  assert.equal(actualizacion.alertaActiva, true);
});

test('CN-04: Valor límite inválido en actualización de stock igual a -1 rechazado (RF2)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'P-300',
    nombre: 'Teclado USB',
    cantidadStock: 2,
    stockMinimo: 1
  });

  const actualizacion = controller.actualizarStock(registro.producto.idProducto, -3);
  const existencia = controller.consultarExistencias('P-300');

  assert.equal(actualizacion.exito, false);
  assert.equal(existencia.productos[0].cantidadStock, 2);
});

test('CN-05: Consulta de existencias general y filtrada por código o nombre (RF3)', () => {
  const controller = new InventarioController();
  controller.registrarProducto({
    codigo: 'MON-01',
    nombre: 'Monitor IPS 24',
    cantidadStock: 8,
    stockMinimo: 3
  });
  controller.registrarProducto({
    codigo: 'IMP-02',
    nombre: 'Impresora Láser',
    cantidadStock: 6,
    stockMinimo: 2
  });

  const general = controller.consultarExistencias();
  const porCodigo = controller.consultarExistencias('MON-01');
  const porNombre = controller.consultarExistencias('impresora');

  assert.equal(general.productos.length, 2);
  assert.equal(porCodigo.productos.length, 1);
  assert.equal(porCodigo.productos[0].codigo, 'MON-01');
  assert.equal(porNombre.productos.length, 1);
  assert.equal(porNombre.productos[0].codigo, 'IMP-02');
});

test('CN-06: Generación de alerta de stock mínimo y tiempo de respuesta < 3000 ms (RF4 + RNF2)', () => {
  const controller = new InventarioController();
  const registro = controller.registrarProducto({
    codigo: 'SSD-500',
    nombre: 'Disco SSD 500GB',
    cantidadStock: 10,
    stockMinimo: 4
  });

  const actualizacion = controller.actualizarStock(registro.producto.idProducto, -6);
  const alertas = controller.gestorAlertas.listarAlertas();

  assert.equal(actualizacion.exito, true);
  assert.equal(actualizacion.producto.cantidadStock, 4);
  assert.equal(actualizacion.alertaActiva, true);
  assert.equal(alertas.length, 1);
  assert.match(alertas[0].obtenerMensaje(), /SSD-500/);
  assert.ok(actualizacion.tiempoMs < 3000);
});

