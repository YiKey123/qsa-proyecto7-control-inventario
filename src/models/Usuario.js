/**
 * CL-01: Representa al usuario encargado del control de inventario.
 */
export class Usuario {
  /**
   * @param {Object} [datos]
   * @param {string} [datos.idUsuario]
   * @param {string} [datos.nombre]
   * @param {string} [datos.rol]
   * @param {boolean} [datos.activo]
   */
  constructor({
    idUsuario = 'USR-01',
    nombre = 'Encargado de Inventario',
    rol = 'Encargado de Inventario',
    activo = false
  } = {}) {
    this.idUsuario = idUsuario;
    this.nombre = nombre;
    this.rol = rol;
    this.activo = Boolean(activo);
  }

  /**
   * Inicia la sesión del usuario en el sistema.
   * @returns {boolean} Estado activo tras iniciar sesión.
   */
  iniciarSesion() {
    this.activo = true;
    return this.activo;
  }

  /**
   * Cierra la sesión activa del usuario.
   * @returns {boolean} Estado activo tras cerrar sesión.
   */
  cerrarSesion() {
    this.activo = false;
    return this.activo;
  }

  /**
   * Retorna los permisos habilitados según el estado de sesión del usuario.
   * @returns {string[]} Lista de permisos activos.
   */
  obtenerPermisos() {
    if (!this.activo) {
      return [];
    }
    return [
      'RF1_REGISTRAR',
      'RF2_ACTUALIZAR_STOCK',
      'RF3_CONSULTAR',
      'RF4_ALERTAS'
    ];
  }
}

