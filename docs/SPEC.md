# SPEC - Proyecto 7: Sistema de Control de Inventario (INF-382 UMSA)

## Alcance Estricto (No agregar funciones extra)
- RF1: Registrar productos (código, nombre, stock inicial, stock mínimo).
- RF2: Actualizar stock (ingresos y egresos; rechazar si nuevoStock < 0).
- RF3: Consultar existencias (listado general y filtro por código/nombre).
- RF4: Generar alerta de stock mínimo (cuando cantidadStock <= stockMinimo).
- RNF1: Almacenamiento confiable (persistencia en localStorage con fallback en memoria para tests Node y validación de integridad JSON).
- RNF2: Respuesta menor a 3 segundos (mostrar tiempo de ejecución en ms en la interfaz).

## Clases UML (ES Modules en src/models/)
- CL-01 Usuario.js: idUsuario, nombre, rol, activo | iniciarSesion(), cerrarSesion(), obtenerPermisos()
- CL-02 Producto.js: idProducto, codigo, nombre, cantidadStock, stockMinimo | validarDatos(), estaBajoMinimo(), ajustarCantidad(delta)
- CL-03 InventarioController.js: repositorio, gestorAlertas | registrarProducto(datos), actualizarStock(idProducto, delta), consultarExistencias(filtro)
- CL-04 RepositorioInventario.js: conexionActiva, timeoutSegundos | guardarProducto(producto), actualizarExistenciaBD(idProducto, nuevaCantidad), obtenerProductos(filtro)
- CL-05 MovimientoStock.js: idMovimiento, tipoMovimiento, cantidad, fechaHora | validarMovimiento(), calcularNuevoStock(stockActual), registrarMovimiento()
- CL-06 AlertaStock.js: idAlerta, mensaje, nivelSeveridad, resuelta | crearAlerta(producto), marcarResuelta(), obtenerMensaje()
- CL-07 GestorAlertas.js: alertasActivas | verificarStockMinimo(producto), emitirAlerta(producto), listarAlertas()

## Módulos Críticos para McCabe (V(G) = 4, exactamente 3 decisiones if cada uno)
1. actualizarStock(idProducto, delta):
   - Decisión 1: if (!producto || delta === 0) -> error validación
   - Decisión 2: if (nuevoStock < 0) -> rechazar stock insuficiente
   - Decisión 3: if (nuevoStock <= producto.stockMinimo) -> disparar alerta; else -> confirmar sin alerta
2. verificarStockMinimo(producto):
   - Decisión 1: if (!producto || producto.stockMinimo < 0) -> return false
   - Decisión 2: if (producto.cantidadStock <= producto.stockMinimo) -> rama alerta activa; else -> marcar alerta previa como resuelta
   - Decisión 3 (dentro de alerta activa): if (!alertaExistente) -> emitirAlerta(); else -> actualizar alerta existente