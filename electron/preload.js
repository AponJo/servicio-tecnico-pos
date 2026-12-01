const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  obtenerTasa: () => ipcRenderer.invoke('tasa:obtener'),
  actualizarTasaManual: (data) => ipcRenderer.invoke('tasa:actualizarManual', data),
  sincronizarTasaOficial: () => ipcRenderer.invoke('tasa:sincronizarOficial'),

  listarClientes: () => ipcRenderer.invoke('clientes:listar'),
  crearCliente: (data) => ipcRenderer.invoke('clientes:crear', data),
  historialCliente: (id) => ipcRenderer.invoke('clientes:historial', id),

  listarInventario: () => ipcRenderer.invoke('inventario:listar'),
  guardarInventario: (data) => ipcRenderer.invoke('inventario:guardar', data),

  listarOrdenes: () => ipcRenderer.invoke('ordenes:listar'),
  detalleOrden: (id) => ipcRenderer.invoke('ordenes:detalle', id),
  crearOrden: (data) => ipcRenderer.invoke('ordenes:crear', data),
  validarReparacion: (id) => ipcRenderer.invoke('ordenes:validarReparacion', id),
  cambiarEstadoOrden: (data) => ipcRenderer.invoke('ordenes:cambiarEstado', data),

  crearVentaDirecta: (data) => ipcRenderer.invoke('ventas:crear', data),
  buscarRegistro: (termino) => ipcRenderer.invoke('registro:buscar', termino),

  obtenerAdmin: () => ipcRenderer.invoke('admin:obtenerTodo'),
  guardarAdmin: (data) => ipcRenderer.invoke('admin:guardarConfig', data),
  editarOrdenAdmin: (data) => ipcRenderer.invoke('admin:editarOrden', data),
  eliminarRegistroAdmin: (data) => ipcRenderer.invoke('admin:eliminarRegistro', data),
  generarPdfMesAdmin: (data) => ipcRenderer.invoke('admin:generarPdfMes', data),

  listarImpresoras: () => ipcRenderer.invoke('impresora:listar'),
  imprimir58mm: (data) => ipcRenderer.invoke('impresora:imprimir58mm', data),
  respaldarDb: (carpeta) => ipcRenderer.invoke('db:respaldar', carpeta)
});
