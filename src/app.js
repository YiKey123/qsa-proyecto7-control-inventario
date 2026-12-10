import { RepositorioInventario } from './models/RepositorioInventario.js';
import { GestorAlertas } from './models/GestorAlertas.js';
import { InventarioController } from './models/InventarioController.js';

const DRAFT_STORAGE_KEY = 'qsa_p7_inventario_draft_v1';

const repositorio = new RepositorioInventario();
const gestorAlertas = new GestorAlertas();
const controller = new InventarioController(repositorio, gestorAlertas);

function getElement(id) {
  return document.getElementById(id);
}

function setStatus(mensaje, esError = false, latenciaMs = null) {
  const estadoEl = getElement('estado-operacion');
  if (!estadoEl) return;
  const tiempoTexto =
    typeof latenciaMs === 'number' ? ` (${latenciaMs.toFixed(1)} ms)` : '';
  estadoEl.textContent = `${mensaje}${tiempoTexto}`;
  estadoEl.className = esError ? 'status status-error' : 'status status-ok';
}

function saveDraftState() {
  if (typeof localStorage === 'undefined') return;
  try {
    const draft = {
      prodCodigo: getElement('prod-codigo')?.value ?? '',
      prodNombre: getElement('prod-nombre')?.value ?? '',
      prodStock: getElement('prod-stock')?.value ?? '',
      prodMinimo: getElement('prod-minimo')?.value ?? '',
      movProductoId: getElement('mov-producto')?.value ?? '',
      movDelta: getElement('mov-delta')?.value ?? '',
      filtroTexto: getElement('filtro-busqueda')?.value ?? ''
    };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function restoreDraftState() {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return;
    const draft = JSON.parse(raw);
    if (!draft || typeof draft !== 'object') return;

    if (getElement('prod-codigo') && typeof draft.prodCodigo === 'string') {
      getElement('prod-codigo').value = draft.prodCodigo;
    }
    if (getElement('prod-nombre') && typeof draft.prodNombre === 'string') {
      getElement('prod-nombre').value = draft.prodNombre;
    }
    if (getElement('prod-stock') && typeof draft.prodStock === 'string') {
      getElement('prod-stock').value = draft.prodStock;
    }
    if (getElement('prod-minimo') && typeof draft.prodMinimo === 'string') {
      getElement('prod-minimo').value = draft.prodMinimo;
    }
    if (getElement('filtro-busqueda') && typeof draft.filtroTexto === 'string') {
      getElement('filtro-busqueda').value = draft.filtroTexto;
    }
    if (getElement('mov-delta') && typeof draft.movDelta === 'string') {
      getElement('mov-delta').value = draft.movDelta;
    }
    if (getElement('mov-producto') && typeof draft.movProductoId === 'string' && draft.movProductoId) {
      getElement('mov-producto').value = draft.movProductoId;
    }
  } catch {
    // Ignorar errores de parseo
  }
}

function renderAll() {
  const filtro = getElement('filtro-busqueda')?.value ?? '';
  const productos = controller.consultarExistencias(filtro);
  const todosProductos = controller.consultarExistencias('');
  const alertas = gestorAlertas.listarAlertas();

  // Renderizar selector de producto para movimiento de stock
  const selectMov = getElement('mov-producto');
  if (selectMov) {
    const prevSelected = selectMov.value;
    selectMov.innerHTML = '<option value="">-- Seleccionar producto --</option>';
    for (const p of todosProductos) {
      const opt = document.createElement('option');
      opt.value = String(p.idProducto);
      opt.textContent = `${p.codigo} - ${p.nombre} (Stock: ${p.cantidadStock} / Mín: ${p.stockMinimo})`;
      selectMov.appendChild(opt);
    }
    if (prevSelected) {
      selectMov.value = prevSelected;
    }
  }

  // Renderizar tabla de existencias
  const tbody = getElement('tabla-existencias-body');
  if (tbody) {
    tbody.innerHTML = '';
    if (productos.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="6">No hay productos registrados o que coincidan con el filtro.</td>';
      tbody.appendChild(tr);
    } else {
      for (const p of productos) {
        const bajoMinimo = Number(p.cantidadStock) <= Number(p.stockMinimo);
        const tr = document.createElement('tr');
        tr.className = bajoMinimo ? 'row-alert' : '';
        tr.innerHTML = `
          <td>${p.idProducto}</td>
          <td>${p.codigo}</td>
          <td>${p.nombre}</td>
          <td>${p.cantidadStock}</td>
          <td>${p.stockMinimo}</td>
          <td>${bajoMinimo ? 'BAJO MÍNIMO' : 'NORMAL'}</td>
        `;
        tbody.appendChild(tr);
      }
    }
  }

  // Renderizar alertas activas
  const listaAlertas = getElement('lista-alertas');
  if (listaAlertas) {
    listaAlertas.innerHTML = '';
    if (alertas.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Sin alertas activas de stock mínimo.';
      listaAlertas.appendChild(li);
    } else {
      for (const a of alertas) {
        const li = document.createElement('li');
        li.textContent = `[${a.nivelSeveridad}] ${a.mensaje}`;
        listaAlertas.appendChild(li);
      }
    }
  }
}

function bindEvents() {
  const trackedInputs = [
    'prod-codigo',
    'prod-nombre',
    'prod-stock',
    'prod-minimo',
    'mov-producto',
    'mov-delta',
    'filtro-busqueda'
  ];

  for (const id of trackedInputs) {
    const el = getElement(id);
    if (!el) continue;
    el.addEventListener('input', () => {
      saveDraftState();
      if (id === 'filtro-busqueda') {
        renderAll();
      }
    });
    el.addEventListener('change', saveDraftState);
  }

  const formRegistro = getElement('form-registro-producto');
  if (formRegistro) {
    formRegistro.addEventListener('submit', (e) => {
      e.preventDefault();
      const t0 = performance.now();
      const res = controller.registrarProducto({
        codigo: getElement('prod-codigo')?.value ?? '',
        nombre: getElement('prod-nombre')?.value ?? '',
        cantidadStock: Number(getElement('prod-stock')?.value),
        stockMinimo: Number(getElement('prod-minimo')?.value)
      });
      const dt = performance.now() - t0;

      if (!res.ok) {
        setStatus(res.mensaje, true, dt);
        return;
      }

      if (getElement('prod-codigo')) getElement('prod-codigo').value = '';
      if (getElement('prod-nombre')) getElement('prod-nombre').value = '';
      if (getElement('prod-stock')) getElement('prod-stock').value = '';
      if (getElement('prod-minimo')) getElement('prod-minimo').value = '';
      saveDraftState();
      renderAll();
      setStatus(res.mensaje, false, dt);
    });
  }

  const formMovimiento = getElement('form-actualizar-stock');
  if (formMovimiento) {
    formMovimiento.addEventListener('submit', (e) => {
      e.preventDefault();
      const t0 = performance.now();
      const idProducto = Number(getElement('mov-producto')?.value);
      const delta = Number(getElement('mov-delta')?.value);
      const res = controller.actualizarStock(idProducto, delta);
      const dt = performance.now() - t0;

      if (!res.ok) {
        setStatus(res.mensaje, true, dt);
        return;
      }

      if (getElement('mov-delta')) getElement('mov-delta').value = '';
      saveDraftState();
      renderAll();
      setStatus(res.mensaje, false, dt);
    });
  }

  window.addEventListener('beforeunload', saveDraftState);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      saveDraftState();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  restoreDraftState();
  renderAll();
});
