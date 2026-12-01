const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  obtenerTasa: () => ipcRenderer.invoke('tasa:obtener'),
  actualizarTasaManual: (data) => ipcRenderer.invoke('tasa:actualizarManual', data),
  sincronizarTasaOficial: () => ipcRenderer.invoke('tasa:sincronizarOficial'),

  listarClientes: () => ipcRenderer.invoke('clientes:listar'),
  crearCliente: (data) => ipcRenderer.invoke('clientes:crear', data),
  actualizarCliente: (data) => ipcRenderer.invoke('clientes:actualizar', data),
  eliminarCliente: (id) => ipcRenderer.invoke('clientes:eliminar', id),
  historialCliente: (id) => ipcRenderer.invoke('clientes:historial', id),

  listarElectrodomesticos: () => ipcRenderer.invoke('equipos:listar'),
  crearElectrodomestico: (data) => ipcRenderer.invoke('equipos:crear', data),
  eliminarElectrodomestico: (id) => ipcRenderer.invoke('equipos:eliminar', id),

  listarCitas: () => ipcRenderer.invoke('citas:listar'),
  crearCita: (data) => ipcRenderer.invoke('citas:crear', data),
  cambiarEstadoCita: (data) => ipcRenderer.invoke('citas:cambiarEstado', data),
  eliminarCita: (id) => ipcRenderer.invoke('citas:eliminar', id),

  listarPresupuestos: () => ipcRenderer.invoke('presupuestos:listar'),
  crearPresupuesto: (data) => ipcRenderer.invoke('presupuestos:crear', data),
  convertirPresupuestoAOrden: (id) => ipcRenderer.invoke('presupuestos:aOrden', id),
  eliminarPresupuesto: (id) => ipcRenderer.invoke('presupuestos:eliminar', id),

  listarServicios: () => ipcRenderer.invoke('servicios:listar'),
  crearServicio: (data) => ipcRenderer.invoke('servicios:crear', data),
  eliminarServicio: (id) => ipcRenderer.invoke('servicios:eliminar', id),

  listarInventario: () => ipcRenderer.invoke('inventario:listar'),
  guardarInventario: (data) => ipcRenderer.invoke('inventario:guardar', data),
  eliminarInventario: (id) => ipcRenderer.invoke('inventario:eliminar', id),

  listarOrdenes: () => ipcRenderer.invoke('ordenes:listar'),
  detalleOrden: (id) => ipcRenderer.invoke('ordenes:detalle', id),
  crearOrden: (data) => ipcRenderer.invoke('ordenes:crear', data),
  guardarDiagnostico: (data) => ipcRenderer.invoke('ordenes:diagnostico', data),
  validarReparacion: (id) => ipcRenderer.invoke('ordenes:validarReparacion', id),
  cambiarEstadoOrden: (data) => ipcRenderer.invoke('ordenes:cambiarEstado', data),

  crearVentaDirecta: (data) => ipcRenderer.invoke('ventas:crear', data),
  buscarRegistro: (termino) => ipcRenderer.invoke('registro:buscar', termino),

  listarFacturas: () => ipcRenderer.invoke('facturas:listar'),
  crearFactura: (data) => ipcRenderer.invoke('facturas:crear', data),
  anularFactura: (id) => ipcRenderer.invoke('facturas:anular', id),

  listarPagos: () => ipcRenderer.invoke('pagos:listar'),
  registrarPagoAbono: (data) => ipcRenderer.invoke('pagos:registrar', data),

  listarGastos: () => ipcRenderer.invoke('gastos:listar'),
  crearGasto: (data) => ipcRenderer.invoke('gastos:crear', data),

  listarProveedores: () => ipcRenderer.invoke('proveedores:listar'),
  crearProveedor: (data) => ipcRenderer.invoke('proveedores:crear', data),

  listarCompras: () => ipcRenderer.invoke('compras:listar'),
  crearCompra: (data) => ipcRenderer.invoke('compras:crear', data),

  obtenerAdmin: () => ipcRenderer.invoke('admin:obtenerTodo'),
  guardarAdmin: (data) => ipcRenderer.invoke('admin:guardarConfig', data),
  editarOrdenAdmin: (data) => ipcRenderer.invoke('admin:editarOrden', data),
  eliminarRegistroAdmin: (data) => ipcRenderer.invoke('admin:eliminarRegistro', data),
  generarPdfMesAdmin: (data) => ipcRenderer.invoke('admin:generarPdfMes', data),

  listarImpresoras: () => ipcRenderer.invoke('impresora:listar'),
  imprimir58mm: (data) => ipcRenderer.invoke('impresora:imprimir58mm', data),
  respaldarDb: (carpeta) => ipcRenderer.invoke('db:respaldar', carpeta),
  enfocarVentana: () => ipcRenderer.invoke('ventana:enfocar')
});
