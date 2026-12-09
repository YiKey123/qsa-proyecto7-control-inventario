import { Usuario } from './models/Usuario.js';
import { InventarioController } from './models/InventarioController.js';

const usuario = new Usuario({
  idUsuario: 'USR-01',
  nombre: 'Encargado de Inventario',
  rol: 'Encargado de Inventario',
  activo: false
});
usuario.iniciarSesion();

const controller = new InventarioController();

const dom = {
  sessionDot: document.getElementById('session-status-dot'),
  userName: document.getElementById('user-name'),
  userRole: document.getElementById('user-role'),
  btnSessionToggle: document.getElementById('btn-session-toggle'),
  rnf1Indicator: document.getElementById('rnf1-indicator'),
  rnf2Indicator: document.getElementById('rnf2-indicator'),
  formRegistrar: document.getElementById('form-registrar'),
  regCodigo: document.getElementById('reg-codigo'),
  regNombre: document.getElementById('reg-nombre'),
  regStock: document.getElementById('reg-stock'),
  regMinimo: document.getElementById('reg-minimo'),
  btnRegistrar: document.getElementById('btn-registrar'),
  feedbackRf1: document.getElementById('feedback-rf1'),
  formMovimiento: document.getElementById('form-movimiento'),
  movProducto: document.getElementById('mov-producto'),
  movTipo: document.getElementById('mov-tipo'),
  movCantidad: document.getElementById('mov-cantidad'),
  btnActualizarStock: document.getElementById('btn-actualizar-stock'),
  feedbackRf2: document.getElementById('feedback-rf2'),
  alertasCount: document.getElementById('alertas-count'),
  alertasContainer: document.getElementById('alertas-container'),
  totalProductos: document.getElementById('total-productos'),
  buscador: document.getElementById('buscador-productos'),
  btnLimpiarBusqueda: document.getElementById('btn-limpiar-busqueda'),
  tablaBody: document.getElementById('tabla-existencias-body')
};

function mostrarFeedback(elemento, mensaje, esExito) {
  elemento.textContent = mensaje;
  elemento.className = `feedback ${esExito ? 'ok' : 'error'}`;
}

function actualizarIndicadoresRNF(tiempoMs = 0) {
  const { usaLocalStorage, integridadValida, conexionActiva } = controller.repositorio;
  const origen = usaLocalStorage ? 'localStorage activo' : 'Memoria local activa';
  const integridad = integridadValida ? 'Integridad JSON verificada' : 'JSON recuperado';

  dom.rnf1Indicator.textContent = conexionActiva
    ? `${origen} · ${integridad}`
    : 'Almacenamiento desconectado';
  dom.rnf1Indicator.className = `rnf-value ${conexionActiva && integridadValida ? 'ok' : 'warn'}`;

  const dentroUmbral = tiempoMs < 3000;
  dom.rnf2Indicator.textContent = `${tiempoMs.toFixed(2)} ms (${
    dentroUmbral ? '< 3000 ms' : '>= 3000 ms'
  })`;
  dom.rnf2Indicator.className = `rnf-value ${dentroUmbral ? 'ok' : 'warn'}`;
}

function renderizarSesion() {
  const permisos = usuario.obtenerPermisos();
  const sesionActiva = usuario.activo && permisos.length > 0;

  dom.userName.textContent = usuario.nombre;
  dom.userRole.textContent = sesionActiva
    ? `Rol: ${usuario.rol} · Sesión activa (${permisos.length} permisos)`
    : `Rol: ${usuario.rol} · Sesión cerrada`;

  dom.sessionDot.classList.toggle('active', sesionActiva);
  dom.btnSessionToggle.textContent = sesionActiva ? 'Cerrar sesión' : 'Iniciar sesión';

  dom.btnRegistrar.disabled = !sesionActiva;
  dom.btnActualizarStock.disabled = !sesionActiva;
  dom.buscador.disabled = !sesionActiva;
}

function renderizarAlertas() {
  const alertas = controller.gestorAlertas.listarAlertas();
  dom.alertasCount.textContent = `RF4 · ${alertas.length} ${alertas.length === 1 ? 'activa' : 'activas'}`;
  dom.alertasCount.classList.toggle('has-alerts', alertas.length > 0);

  if (alertas.length === 0) {
    dom.alertasContainer.innerHTML =
      '<p class="empty-state">Sin alertas activas de stock mínimo.</p>';
    return;
  }

  dom.alertasContainer.innerHTML = '';
  alertas.forEach((alerta) => {
    const item = document.createElement('div');
    item.className = `alert-item ${alerta.nivelSeveridad === 'CRITICO' ? 'critico' : ''}`;

    const texto = document.createElement('span');
    texto.textContent = alerta.obtenerMensaje();

    const severidad = document.createElement('span');
    severidad.className = 'severity-tag';
    severidad.textContent = alerta.nivelSeveridad;

    item.append(texto, severidad);
    dom.alertasContainer.appendChild(item);
  });
}

function renderizarSelectorProductos(productos) {
  const valorPrevio = dom.movProducto.value;
  dom.movProducto.innerHTML = '<option value="">Seleccione un producto...</option>';

  productos.forEach((producto) => {
    const option = document.createElement('option');
    option.value = producto.idProducto;
    option.textContent = `${producto.codigo} - ${producto.nombre} (Stock: ${producto.cantidadStock})`;
    dom.movProducto.appendChild(option);
  });

  if (productos.some((p) => p.idProducto === valorPrevio)) {
    dom.movProducto.value = valorPrevio;
  }
}

function renderizarTablaExistencias(filtro = '') {
  const consulta = controller.consultarExistencias(filtro);
  const todos = controller.consultarExistencias('').productos;
  const sesionActiva = usuario.activo;

  dom.totalProductos.textContent = `RF3 · ${consulta.productos.length} ${
    consulta.productos.length === 1 ? 'producto' : 'productos'
  }`;

  renderizarSelectorProductos(todos);

  if (consulta.productos.length === 0) {
    dom.tablaBody.innerHTML =
      '<tr><td colspan="6" class="empty-state">No se encontraron productos para el criterio ingresado.</td></tr>';
    return consulta.tiempoMs;
  }

  dom.tablaBody.innerHTML = '';
  consulta.productos.forEach((producto) => {
    const tr = document.createElement('tr');

    const tdCodigo = document.createElement('td');
    tdCodigo.className = 'code-cell';
    tdCodigo.textContent = producto.codigo;

    const tdNombre = document.createElement('td');
    tdNombre.textContent = producto.nombre;

    const tdStock = document.createElement('td');
    tdStock.className = 'num';
    tdStock.textContent = String(producto.cantidadStock);

    const tdMinimo = document.createElement('td');
    tdMinimo.className = 'num';
    tdMinimo.textContent = String(producto.stockMinimo);

    const tdEstado = document.createElement('td');
    const pill = document.createElement('span');
    if (producto.cantidadStock === 0) {
      pill.className = 'stock-pill critico';
      pill.textContent = 'Agotado';
    } else if (producto.estaBajoMinimo()) {
      pill.className = 'stock-pill bajo';
      pill.textContent = 'Bajo mínimo';
    } else {
      pill.className = 'stock-pill ok';
      pill.textContent = 'Normal';
    }
    tdEstado.appendChild(pill);

    const tdAcciones = document.createElement('td');
    const wrap = document.createElement('div');
    wrap.className = 'quick-actions';

    const btnRestar = document.createElement('button');
    btnRestar.type = 'button';
    btnRestar.className = 'btn btn-secondary btn-quick';
    btnRestar.textContent = '-1';
    btnRestar.disabled = !sesionActiva;
    btnRestar.title = 'Egreso rápido de 1 unidad';
    btnRestar.addEventListener('click', () => ejecutarMovimiento(producto.idProducto, -1));

    const btnSumar = document.createElement('button');
    btnSumar.type = 'button';
    btnSumar.className = 'btn btn-secondary btn-quick';
    btnSumar.textContent = '+1';
    btnSumar.disabled = !sesionActiva;
    btnSumar.title = 'Ingreso rápido de 1 unidad';
    btnSumar.addEventListener('click', () => ejecutarMovimiento(producto.idProducto, 1));

    wrap.append(btnRestar, btnSumar);
    tdAcciones.appendChild(wrap);

    tr.append(tdCodigo, tdNombre, tdStock, tdMinimo, tdEstado, tdAcciones);
    dom.tablaBody.appendChild(tr);
  });

  return consulta.tiempoMs;
}

function ejecutarMovimiento(idProducto, delta) {
  if (!usuario.activo) {
    mostrarFeedback(dom.feedbackRf2, 'Debe iniciar sesión para actualizar el stock.', false);
    return;
  }

  const resultado = controller.actualizarStock(idProducto, delta);
  mostrarFeedback(dom.feedbackRf2, resultado.mensaje, resultado.exito);
  renderizarTablaExistencias(dom.buscador.value);
  renderizarAlertas();
  actualizarIndicadoresRNF(resultado.tiempoMs);
}

dom.btnSessionToggle.addEventListener('click', () => {
  if (usuario.activo) {
    usuario.cerrarSesion();
  } else {
    usuario.iniciarSesion();
  }
  renderizarSesion();
  renderizarTablaExistencias(dom.buscador.value);
});

dom.formRegistrar.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!usuario.activo) {
    mostrarFeedback(dom.feedbackRf1, 'Debe iniciar sesión para registrar productos.', false);
    return;
  }

  const cantidadStock =
    dom.regStock.value.trim() === '' ? Number.NaN : Number(dom.regStock.value);
  const stockMinimo =
    dom.regMinimo.value.trim() === '' ? Number.NaN : Number(dom.regMinimo.value);

  const resultado = controller.registrarProducto({
    codigo: dom.regCodigo.value,
    nombre: dom.regNombre.value,
    cantidadStock,
    stockMinimo
  });

  mostrarFeedback(dom.feedbackRf1, resultado.mensaje, resultado.exito);

  if (resultado.exito) {
    dom.formRegistrar.reset();
    dom.regStock.value = '0';
    dom.regMinimo.value = '5';
  }

  renderizarTablaExistencias(dom.buscador.value);
  renderizarAlertas();
  actualizarIndicadoresRNF(resultado.tiempoMs);
});

dom.formMovimiento.addEventListener('submit', (event) => {
  event.preventDefault();
  const idProducto = dom.movProducto.value;
  const cantidad =
    dom.movCantidad.value.trim() === '' ? Number.NaN : Number(dom.movCantidad.value);
  const signo = dom.movTipo.value === 'EGRESO' ? -1 : 1;
  const delta = Number.isFinite(cantidad) && cantidad > 0 ? cantidad * signo : 0;

  ejecutarMovimiento(idProducto, delta);
});

dom.buscador.addEventListener('input', () => {
  const tiempoMs = renderizarTablaExistencias(dom.buscador.value);
  actualizarIndicadoresRNF(tiempoMs);
});

dom.btnLimpiarBusqueda.addEventListener('click', () => {
  dom.buscador.value = '';
  const tiempoMs = renderizarTablaExistencias('');
  actualizarIndicadoresRNF(tiempoMs);
});

renderizarSesion();
const tiempoInicialMs = renderizarTablaExistencias('');
renderizarAlertas();
actualizarIndicadoresRNF(tiempoInicialMs);

