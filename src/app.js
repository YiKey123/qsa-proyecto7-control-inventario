import { RepositorioInventario } from './models/RepositorioInventario.js';
import { GestorAlertas } from './models/GestorAlertas.js';
import { InventarioController } from './models/InventarioController.js';

const DRAFT_STORAGE_KEY = 'qsa_p7_inventario_draft_v1';
const SESSION_STORAGE_KEY = 'qsa_p7_inventario_sesion_v1';

const repositorio = new RepositorioInventario();
const gestorAlertas = new GestorAlertas();
const controller = new InventarioController(repositorio, gestorAlertas);

let sesionActiva = loadSessionState();

function getElement(id) {
  return document.getElementById(id);
}

function loadSessionState() {
  if (typeof localStorage === 'undefined') return true;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw === null) return true;
    return JSON.parse(raw) !== false;
  } catch {
    return true;
  }
}

function saveSessionState(activa) {
  sesionActiva = Boolean(activa);
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sesionActiva));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function renderSessionUI() {
  const dot = getElement('session-status-dot');
  const roleEl = getElement('user-role');
  const btnToggle = getElement('btn-session-toggle');

  if (dot) {
    dot.className = sesionActiva ? 'status-dot active' : 'status-dot inactive';
  }
  if (roleEl) {
    roleEl.textContent = sesionActiva
      ? 'Rol: Encargado de Inventario · Sesión activa'
      : 'Rol: Encargado de Inventario · Sesión cerrada';
  }
  if (btnToggle) {
    btnToggle.textContent = sesionActiva ? 'Cerrar sesión' : 'Iniciar sesión';
  }
}

function updateRnfIndicators(latenciaMs = null) {
  const rnf1 = getElement('rnf1-indicator');
  const rnf2 = getElement('rnf2-indicator');

  if (rnf1) {
    if (repositorio.conexionActiva) {
      rnf1.textContent = 'localStorage activo · Integridad JSON verificada';
      rnf1.className = 'rnf-value ok';
    } else {
      rnf1.textContent = 'Modo respaldo en memoria · Revisar almacenamiento';
      rnf1.className = 'rnf-value warn';
    }
  }

  if (rnf2 && typeof latenciaMs === 'number' && Number.isFinite(latenciaMs)) {
    const dentroLimite = latenciaMs < 3000;
    rnf2.textContent = `${latenciaMs.toFixed(2)} ms (< 3000 ms)`;
    rnf2.className = dentroLimite ? 'rnf-value ok' : 'rnf-value warn';
  }
}

function setFeedback(elementId, mensaje, esError = false, inputErrorId = null) {
  const el = getElement(elementId);
  if (el) {
    el.textContent = mensaje;
    el.className = esError ? 'feedback feedback-error is-error' : 'feedback feedback-ok is-ok';
    el.setAttribute('aria-invalid', esError ? 'true' : 'false');
  }

  if (inputErrorId) {
    const inputEl = getElement(inputErrorId);
    if (inputEl) {
      inputEl.classList.toggle('input-error', Boolean(esError));
      inputEl.setAttribute('aria-invalid', esError ? 'true' : 'false');
    }
  }
}

function clearFieldError(inputId, feedbackId = null) {
  const inputEl = getElement(inputId);
  if (inputEl) {
    inputEl.classList.remove('input-error');
    inputEl.removeAttribute('aria-invalid');
  }
  if (feedbackId) {
    const fb = getElement(feedbackId);
    if (fb && fb.classList.contains('feedback-error')) {
      fb.textContent = '';
      fb.className = 'feedback';
    }
  }
}

function saveDraftState() {
  if (typeof localStorage === 'undefined') return;
  try {
    const draft = {
      regCodigo: getElement('reg-codigo')?.value ?? '',
      regNombre: getElement('reg-nombre')?.value ?? '',
      regStock: getElement('reg-stock')?.value ?? '0',
      regMinimo: getElement('reg-minimo')?.value ?? '5',
      movProducto: getElement('mov-producto')?.value ?? '',
      movTipo: getElement('mov-tipo')?.value ?? 'INGRESO',
      movCantidad: getElement('mov-cantidad')?.value ?? '1',
      buscador: getElement('buscador-productos')?.value ?? ''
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

    if (getElement('reg-codigo') && typeof draft.regCodigo === 'string') {
      getElement('reg-codigo').value = draft.regCodigo;
    }
    if (getElement('reg-nombre') && typeof draft.regNombre === 'string') {
      getElement('reg-nombre').value = draft.regNombre;
    }
    if (getElement('reg-stock') && typeof draft.regStock === 'string') {
      getElement('reg-stock').value = draft.regStock;
    }
    if (getElement('reg-minimo') && typeof draft.regMinimo === 'string') {
      getElement('reg-minimo').value = draft.regMinimo;
    }
    if (getElement('mov-tipo') && typeof draft.movTipo === 'string') {
      getElement('mov-tipo').value = draft.movTipo;
    }
    if (getElement('mov-cantidad') && typeof draft.movCantidad === 'string') {
      getElement('mov-cantidad').value = draft.movCantidad;
    }
    if (getElement('buscador-productos') && typeof draft.buscador === 'string') {
      getElement('buscador-productos').value = draft.buscador;
    }
    if (getElement('mov-producto') && typeof draft.movProducto === 'string' && draft.movProducto) {
      getElement('mov-producto').value = draft.movProducto;
    }
  } catch {
    // Ignorar errores de parseo
  }
}

function formatAlertText(alerta, todosProductos) {
  if (alerta.mensaje && String(alerta.mensaje).trim().length > 0) {
    return String(alerta.mensaje).trim();
  }
  const prod = todosProductos.find((p) => Number(p.idProducto) === Number(alerta.idProducto));
  if (prod) {
    return prod.cantidadStock === 0
      ? `Stock agotado para ${prod.nombre} (${prod.codigo}): 0 / mín. ${prod.stockMinimo}`
      : `Stock bajo mínimo para ${prod.nombre} (${prod.codigo}): ${prod.cantidadStock} / mín. ${prod.stockMinimo}`;
  }
  return `Producto #${alerta.idProducto} en o bajo el stock mínimo`;
}

function renderAll() {
  renderSessionUI();

  const filtro = getElement('buscador-productos')?.value ?? '';
  const todosProductos = controller.consultarExistencias('');
  const productos = controller.consultarExistencias(filtro);
  const alertas = gestorAlertas.listarAlertas();

  const totalBadge = getElement('total-productos');
  if (totalBadge) {
    totalBadge.textContent = `RF3 · ${productos.length} de ${todosProductos.length} productos`;
  }

  const alertasBadge = getElement('alertas-count');
  if (alertasBadge) {
    alertasBadge.textContent = `RF4 · ${alertas.length} activas`;
  }

  const selectMov = getElement('mov-producto');
  if (selectMov) {
    let draftProducto = '';
    if (typeof localStorage !== 'undefined') {
      try {
        const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (rawDraft) {
          draftProducto = JSON.parse(rawDraft)?.movProducto ?? '';
        }
      } catch {
        draftProducto = '';
      }
    }
    const prevSelected = selectMov.value || draftProducto;

    selectMov.innerHTML = '<option value="">Seleccione un producto...</option>';
    for (const p of todosProductos) {
      const opt = document.createElement('option');
      opt.value = String(p.idProducto);
      opt.textContent = `${p.codigo} · ${p.nombre} (Stock: ${p.cantidadStock} / Mín: ${p.stockMinimo})`;
      selectMov.appendChild(opt);
    }
    if (prevSelected && todosProductos.some((p) => String(p.idProducto) === String(prevSelected))) {
      selectMov.value = prevSelected;
    } else {
      selectMov.value = '';
    }
  }

  const tbody = getElement('tabla-existencias-body');
  if (tbody) {
    if (productos.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-state">
            ${
              todosProductos.length === 0
                ? 'No hay productos registrados todavía.'
                : 'No hay productos registrados o que coincidan con el filtro.'
            }
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = productos
        .map((p) => {
          const bajoMinimo = Number(p.cantidadStock) <= Number(p.stockMinimo);
          return `
            <tr class="${bajoMinimo ? 'row-alert row-low-stock' : ''}">
              <td>${p.codigo}</td>
              <td>${p.nombre}</td>
              <td class="num">${p.cantidadStock}</td>
              <td class="num">${p.stockMinimo}</td>
              <td>
                <span class="status-pill ${bajoMinimo ? 'pill-alert' : 'pill-ok'}">
                  ${bajoMinimo ? 'BAJO MÍNIMO' : 'NORMAL'}
                </span>
              </td>
              <td class="actions-col">
                <button
                  type="button"
                  class="btn btn-small btn-secondary"
                  data-action="delta"
                  data-id="${p.idProducto}"
                  data-delta="1"
                  title="Sumar 1 unidad"
                >+1</button>
                <button
                  type="button"
                  class="btn btn-small btn-secondary"
                  data-action="delta"
                  data-id="${p.idProducto}"
                  data-delta="-1"
                  title="Restar 1 unidad"
                >-1</button>
                <button
                  type="button"
                  class="btn btn-small btn-danger"
                  data-action="delete"
                  data-id="${p.idProducto}"
                  data-label="${p.codigo} · ${p.nombre}"
                  title="Eliminar producto"
                >Eliminar</button>
              </td>
            </tr>
          `;
        })
        .join('');
    }
  }

  const alertsContainer = getElement('alertas-container');
  if (alertsContainer) {
    if (alertas.length === 0) {
      alertsContainer.innerHTML = '<p class="empty-state">Sin alertas activas de stock mínimo.</p>';
    } else {
      alertsContainer.innerHTML = alertas
        .map((a) => {
          const sev = a.nivelSeveridad === 'CRITICO' ? 'CRITICO' : 'ADVERTENCIA';
          const texto = formatAlertText(a, todosProductos);
          return `
            <div class="alert-item alert-${sev.toLowerCase()}">
              <span class="alert-badge">[${sev}]</span>
              <span class="alert-text">${texto}</span>
            </div>
          `;
        })
        .join('');
    }
  }

  updateRnfIndicators();
}

function bindEvents() {
  const btnSession = getElement('btn-session-toggle');
  if (btnSession) {
    btnSession.addEventListener('click', () => {
      const t0 = performance.now();
      saveSessionState(!sesionActiva);
      renderSessionUI();
      updateRnfIndicators(performance.now() - t0);
    });
  }

  const trackedIds = [
    'reg-codigo',
    'reg-nombre',
    'reg-stock',
    'reg-minimo',
    'mov-producto',
    'mov-tipo',
    'mov-cantidad',
    'buscador-productos'
  ];

  for (const id of trackedIds) {
    const el = getElement(id);
    if (!el) continue;
    el.addEventListener('input', () => {
      saveDraftState();
      if (id === 'buscador-productos') {
        renderAll();
      }
      if (id === 'mov-cantidad') {
        clearFieldError('mov-cantidad', 'feedback-rf2');
      }
    });
    el.addEventListener('change', () => {
      saveDraftState();
      if (id === 'buscador-productos') {
        renderAll();
      }
      if (id === 'mov-producto') {
        clearFieldError('mov-cantidad', 'feedback-rf2');
      }
    });
  }

  const btnLimpiar = getElement('btn-limpiar-busqueda');
  if (btnLimpiar) {
    btnLimpiar.addEventListener('click', () => {
      const buscador = getElement('buscador-productos');
      if (buscador) {
        buscador.value = '';
      }
      saveDraftState();
      renderAll();
    });
  }

  const formRegistrar = getElement('form-registrar');
  if (formRegistrar) {
    formRegistrar.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!sesionActiva) {
        setFeedback('feedback-rf1', 'Error: Inicie sesión para registrar productos.', true);
        return;
      }

      const t0 = performance.now();
      const res = controller.registrarProducto({
        codigo: getElement('reg-codigo')?.value ?? '',
        nombre: getElement('reg-nombre')?.value ?? '',
        cantidadStock: Number(getElement('reg-stock')?.value),
        stockMinimo: Number(getElement('reg-minimo')?.value)
      });
      const dt = performance.now() - t0;
      updateRnfIndicators(dt);

      if (!res.ok) {
        setFeedback('feedback-rf1', `Error: ${res.mensaje}`, true);
        return;
      }

      if (getElement('reg-codigo')) getElement('reg-codigo').value = '';
      if (getElement('reg-nombre')) getElement('reg-nombre').value = '';
      if (getElement('reg-stock')) getElement('reg-stock').value = '0';
      if (getElement('reg-minimo')) getElement('reg-minimo').value = '5';
      saveDraftState();
      renderAll();
      setFeedback('feedback-rf1', `${res.mensaje} (${dt.toFixed(2)} ms)`, false);
    });
  }

  const formMovimiento = getElement('form-movimiento');
  if (formMovimiento) {
    formMovimiento.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!sesionActiva) {
        setFeedback('feedback-rf2', 'Error: Inicie sesión para actualizar el stock.', true);
        return;
      }

      const idProducto = Number(getElement('mov-producto')?.value);
      const tipo = getElement('mov-tipo')?.value ?? 'INGRESO';
      const cantidad = Number(getElement('mov-cantidad')?.value);

      if (!idProducto) {
        setFeedback('feedback-rf2', 'Error: Seleccione un producto válido.', true, 'mov-producto');
        return;
      }
      if (!Number.isFinite(cantidad) || cantidad <= 0) {
        setFeedback('feedback-rf2', 'Error: Ingrese una cantidad mayor a 0.', true, 'mov-cantidad');
        return;
      }

      const delta = tipo === 'EGRESO' ? -Math.abs(cantidad) : Math.abs(cantidad);
      const t0 = performance.now();
      const res = controller.actualizarStock(idProducto, delta);
      const dt = performance.now() - t0;
      updateRnfIndicators(dt);

      if (!res.ok) {
        setFeedback(
          'feedback-rf2',
          `Error: ${res.mensaje} (${dt.toFixed(2)} ms)`,
          true,
          'mov-cantidad'
        );
        return;
      }

      clearFieldError('mov-cantidad');
      if (getElement('mov-cantidad')) getElement('mov-cantidad').value = '1';
      saveDraftState();
      renderAll();
      setFeedback('feedback-rf2', `${res.mensaje} (${dt.toFixed(2)} ms)`, false);
    });
  }

  const tbody = getElement('tabla-existencias-body');
  if (tbody) {
    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action][data-id]');
      if (!btn) return;

      if (!sesionActiva) {
        setFeedback('feedback-rf2', 'Error: Inicie sesión para modificar el inventario.', true);
        return;
      }

      const action = btn.getAttribute('data-action');
      const idProducto = Number(btn.getAttribute('data-id'));

      if (action === 'delete') {
        const label = btn.getAttribute('data-label') || `ID ${idProducto}`;
        let confirmado = true;
        try {
          if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
            confirmado = window.confirm(`¿Eliminar el producto "${label}" del inventario?`);
          }
        } catch {
          confirmado = true;
        }

        if (!confirmado) {
          return;
        }

        const t0 = performance.now();
        const res = controller.eliminarProducto(idProducto);
        const dt = performance.now() - t0;
        updateRnfIndicators(dt);

        if (!res.ok) {
          setFeedback('feedback-rf2', `Error: ${res.mensaje} (${dt.toFixed(2)} ms)`, true);
          return;
        }

        if (getElement('mov-producto')?.value === String(idProducto)) {
          getElement('mov-producto').value = '';
        }
        saveDraftState();
        renderAll();
        setFeedback('feedback-rf2', `${res.mensaje} (${dt.toFixed(2)} ms)`, false);
        return;
      }

      const delta = Number(btn.getAttribute('data-delta'));
      const t0 = performance.now();
      const res = controller.actualizarStock(idProducto, delta);
      const dt = performance.now() - t0;
      updateRnfIndicators(dt);

      if (!res.ok) {
        setFeedback(
          'feedback-rf2',
          `Error: ${res.mensaje} (${dt.toFixed(2)} ms)`,
          true,
          'mov-cantidad'
        );
      } else {
        clearFieldError('mov-cantidad');
        setFeedback('feedback-rf2', `${res.mensaje} (${dt.toFixed(2)} ms)`, false);
      }
      renderAll();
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
