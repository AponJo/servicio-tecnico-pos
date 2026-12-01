import React, { useEffect, useState } from 'react';
import {
  Wrench,
  ShoppingBag,
  Search,
  Package,
  Users,
  ShieldCheck,
  Printer,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Edit3,
  FileText,
  HardDriveDownload,
  Lock
} from 'lucide-react';

declare global {
  interface Window {
    api: any;
  }
}

type TabKey = 'registro' | 'nueva_orden' | 'venta_directa' | 'inventario' | 'clientes' | 'admin';

const fmtBs = (montoUsd: number, tasa: number) => {
  const val = Number(montoUsd || 0) * Number(tasa || 0);
  return `Bs. ${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function App() {
  const [tab, setTab] = useState<TabKey>('registro');
  const [tasaInfo, setTasaInfo] = useState<{ tasa_bs: number; fuente: string }>({ tasa_bs: 50, fuente: 'INICIAL' });
  const [tasaManualInput, setTasaManualInput] = useState('');

  const [registros, setRegistros] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');

  const [clientes, setClientes] = useState<any[]>([]);
  const [clienteSeleccionadoHistorial, setClienteSeleccionadoHistorial] = useState<any>(null);
  const [historialClienteData, setHistorialClienteData] = useState<{ ordenes: any[]; ventas: any[] }>({ ordenes: [], ventas: [] });
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', telefono: '', cedula_rif: '', direccion: '', notas: '' });

  const [inventario, setInventario] = useState<any[]>([]);
  const [formRepuesto, setFormRepuesto] = useState({
    id: 0,
    codigo: '',
    nombre: '',
    categoria: 'Repuesto',
    precio_usd: '',
    stock_disponible: '',
    stock_minimo: '1'
  });

  // Nueva Orden (Local / Domicilio)
  const [clienteIdOrden, setClienteIdOrden] = useState('');
  const [modalidad, setModalidad] = useState<'LOCAL' | 'DOMICILIO'>('LOCAL');
  const [equipoDesc, setEquipoDesc] = useState('');
  const [serialImei, setSerialImei] = useState('');
  const [fallaReportada, setFallaReportada] = useState('');
  const [tecnicoAsignado, setTecnicoAsignado] = useState('');
  const [direccionVisita, setDireccionVisita] = useState('');
  const [referenciaVisita, setReferenciaVisita] = useState('');
  const [costoTraslado, setCostoTraslado] = useState('');
  const [manoObra, setManoObra] = useState('');
  const [abonoUsd, setAbonoUsd] = useState('');
  const [repuestosOrden, setRepuestosOrden] = useState<{ repuesto_id: number; nombre: string; cantidad: number; precio_unitario_usd: number }[]>([]);
  const [repuestoSelId, setRepuestoSelId] = useState('');
  const [repuestoSelCant, setRepuestoSelCant] = useState('1');

  // Venta Directa
  const [clienteIdVenta, setClienteIdVenta] = useState('');
  const [metodoPagoVenta, setMetodoPagoVenta] = useState('Efectivo / Pago Móvil');
  const [carritoVenta, setCarritoVenta] = useState<{ repuesto_id: number; nombre: string; cantidad: number; precio_unitario_usd: number }[]>([]);
  const [ventaRepId, setVentaRepId] = useState('');
  const [ventaRepCant, setVentaRepCant] = useState('1');

  // Admin & Ticket 58mm
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminDesbloqueado, setAdminDesbloqueado] = useState(false);
  const [adminConfig, setAdminConfig] = useState<any>({});
  const [adminUi, setAdminUi] = useState<any>({});
  const [auditoria, setAuditoria] = useState<any[]>([]);
  const [impresoras, setImpresoras] = useState<any[]>([]);
  const [mesReporte, setMesReporte] = useState(new Date().toISOString().slice(0, 7));
  const [rutaRespaldoUsb, setRutaRespaldoUsb] = useState('');
  const [ordenEditando, setOrdenEditando] = useState<any>(null);

  const cargarTodo = async () => {
    if (!window.api) return;
    const [tasa, cli, inv, reg, adm, prts] = await Promise.all([
      window.api.obtenerTasa(),
      window.api.listarClientes(),
      window.api.listarInventario(),
      window.api.buscarRegistro(busqueda),
      window.api.obtenerAdmin(),
      window.api.listarImpresoras()
    ]);
    if (tasa) setTasaInfo(tasa);
    setClientes(cli || []);
    setInventario(inv || []);
    setRegistros(reg || []);
    if (adm) {
      setAdminConfig(adm.config || {});
      setAdminUi(adm.ui || {});
      setAuditoria(adm.auditoria || []);
    }
    setImpresoras(prts || []);
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  useEffect(() => {
    if (!window.api) return;
    window.api.buscarRegistro(busqueda).then((res: any[]) => setRegistros(res || []));
  }, [busqueda]);

  const handleSincronizarTasa = async () => {
    const res = await window.api.sincronizarTasaOficial();
    if (res.ok) {
      await cargarTodo();
      alert(`Tasa oficial actualizada: Bs. ${Number(res.tasa).toFixed(2)}`);
    } else {
      alert(res.error || 'No se pudo consultar la tasa oficial.');
    }
  };

  const handleFijarTasaManual = async () => {
    const num = Number(tasaManualInput);
    if (!num || num <= 0) return alert('Ingrese una tasa válida mayor a 0.');
    await window.api.actualizarTasaManual({ tasa_bs: num, fuente: 'MANUAL' });
    setTasaManualInput('');
    await cargarTodo();
  };

  const agregarRepuestoAOrden = () => {
    const item = inventario.find((r) => String(r.id) === String(repuestoSelId));
    const cant = Math.max(1, Number(repuestoSelCant || 1));
    if (!item) return;
    if (cant > item.stock_disponible) {
      return alert(`Stock disponible insuficiente (${item.stock_disponible} disponibles).`);
    }
    setRepuestosOrden((prev) => {
      const idx = prev.findIndex((p) => p.repuesto_id === item.id);
      if (idx >= 0) {
        const copia = [...prev];
        copia[idx].cantidad += cant;
        return copia;
      }
      return [...prev, { repuesto_id: item.id, nombre: item.nombre, cantidad: cant, precio_unitario_usd: Number(item.precio_usd) }];
    });
    setRepuestoSelId('');
    setRepuestoSelCant('1');
  };

  const handleCrearOrden = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteIdOrden || !equipoDesc.trim()) {
      return alert('Seleccione un cliente y describa el equipo.');
    }
    const creada = await window.api.crearOrden({
      cliente_id: Number(clienteIdOrden),
      modalidad,
      equipo_descripcion: equipoDesc.trim(),
      serial_imei: serialImei.trim(),
      falla_reportada: fallaReportada.trim(),
      tecnico_asignado: tecnicoAsignado.trim(),
      direccion_visita: modalidad === 'DOMICILIO' ? direccionVisita.trim() : '',
      referencia_visita: modalidad === 'DOMICILIO' ? referenciaVisita.trim() : '',
      costo_traslado_usd: modalidad === 'DOMICILIO' ? Number(costoTraslado || 0) : 0,
      mano_obra_usd: Number(manoObra || 0),
      abono_usd: Number(abonoUsd || 0),
      tasa_aplicada_bs: Number(tasaInfo.tasa_bs),
      repuestos: repuestosOrden
    });

    setClienteIdOrden('');
    setEquipoDesc('');
    setSerialImei('');
    setFallaReportada('');
    setTecnicoAsignado('');
    setDireccionVisita('');
    setReferenciaVisita('');
    setCostoTraslado('');
    setManoObra('');
    setAbonoUsd('');
    setRepuestosOrden([]);
    await cargarTodo();
    setTab('registro');
    alert(`Orden ${creada.codigo_orden} registrada. Repuestos marcados como RESERVADOS hasta validar.`);
  };

  const handleValidarOrden = async (id: number) => {
    const res = await window.api.validarReparacion(id);
    if (res.ok) {
      await cargarTodo();
      alert('Reparación validada y repuestos descontados del inventario real.');
    } else {
      alert(res.error || 'No se pudo validar la reparación.');
    }
  };

  const handleImprimirRegistro = async (reg: any) => {
    const tasaReg = Number(reg.tasa_bs || tasaInfo.tasa_bs);
    const totalBsTexto = fmtBs(Number(reg.total_usd || 0), tasaReg);
    const titulo = adminConfig.ticket_titulo || 'SERVICIO TÉCNICO ESPECIALIZADO';
    const subtitulo = adminConfig.ticket_subtitulo || 'NOTA DE ENTREGA / COMPROBANTE INTERNO (NO FISCAL)';
    const contacto = adminConfig.ticket_rif_tel || '';
    const pie = adminConfig.ticket_pie || '';
    const mostrarTasa = adminConfig.ticket_mostrar_tasa === '1';

    const htmlTicket = `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { width: 54mm; margin: 0 auto; padding: 4px; font-family: monospace; font-size: 10px; color: #000; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .line { border-top: 1px dashed #000; margin: 5px 0; }
        .row { display: flex; justify-content: space-between; margin: 2px 0; }
      </style>
    </head>
    <body>
      <div class="center bold" style="font-size:12px;">${titulo}</div>
      <div class="center" style="font-size:9px;">${subtitulo}</div>
      ${contacto ? `<div class="center" style="font-size:9px;">${contacto}</div>` : ''}
      <div class="line"></div>
      <div><strong>Código:</strong> ${reg.codigo}</div>
      <div><strong>Tipo:</strong> ${reg.tipo} (${reg.subtipo})</div>
      <div><strong>Cliente:</strong> ${reg.cliente}</div>
      <div><strong>Detalle:</strong> ${reg.detalle}</div>
      <div><strong>Estado:</strong> ${reg.estado}</div>
      ${mostrarTasa ? `<div><strong>Tasa ref.:</strong> Bs. ${tasaReg.toFixed(2)}</div>` : ''}
      <div class="line"></div>
      <div class="row bold" style="font-size:12px;">
        <span>TOTAL:</span>
        <span>${totalBsTexto}</span>
      </div>
      <div class="line"></div>
      <div class="center" style="font-size:9px;">${pie}</div>
    </body>
    </html>`;

    const res = await window.api.imprimir58mm({
      htmlTicket,
      deviceName: adminConfig.impresora_nombre || ''
    });
    if (!res?.ok) {
      alert(res?.error || 'Enviado a cola de impresión.');
    }
  };

  const handleAgregarCarritoVenta = () => {
    const item = inventario.find((r) => String(r.id) === String(ventaRepId));
    const cant = Math.max(1, Number(ventaRepCant || 1));
    if (!item) return;
    if (cant > item.stock_disponible) {
      return alert(`Stock disponible insuficiente (${item.stock_disponible}).`);
    }
    setCarritoVenta((prev) => {
      const idx = prev.findIndex((p) => p.repuesto_id === item.id);
      if (idx >= 0) {
        const copia = [...prev];
        copia[idx].cantidad += cant;
        return copia;
      }
      return [...prev, { repuesto_id: item.id, nombre: item.nombre, cantidad: cant, precio_unitario_usd: Number(item.precio_usd) }];
    });
    setVentaRepId('');
    setVentaRepCant('1');
  };

  const handleCobrarVentaDirecta = async () => {
    if (carritoVenta.length === 0) return alert('Agregue al menos un repuesto a la venta.');
    const creada = await window.api.crearVentaDirecta({
      cliente_id: clienteIdVenta ? Number(clienteIdVenta) : null,
      metodo_pago: metodoPagoVenta,
      tasa_aplicada_bs: Number(tasaInfo.tasa_bs),
      items: carritoVenta
    });
    setCarritoVenta([]);
    setClienteIdVenta('');
    await cargarTodo();
    setTab('registro');
    alert(`Venta ${creada.codigo_venta} registrada y stock descontado.`);
  };

  const handleGuardarRepuesto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formRepuesto.codigo.trim() || !formRepuesto.nombre.trim()) return;
    await window.api.guardarInventario({
      id: formRepuesto.id || undefined,
      codigo: formRepuesto.codigo.trim(),
      nombre: formRepuesto.nombre.trim(),
      categoria: formRepuesto.categoria.trim() || 'Repuesto',
      precio_usd: Number(formRepuesto.precio_usd || 0),
      stock_disponible: Number(formRepuesto.stock_disponible || 0),
      stock_minimo: Number(formRepuesto.stock_minimo || 1)
    });
    setFormRepuesto({ id: 0, codigo: '', nombre: '', categoria: 'Repuesto', precio_usd: '', stock_disponible: '', stock_minimo: '1' });
    await cargarTodo();
  };

  const handleCrearCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoCliente.nombre.trim()) return;
    await window.api.crearCliente(nuevoCliente);
    setNuevoCliente({ nombre: '', telefono: '', cedula_rif: '', direccion: '', notas: '' });
    await cargarTodo();
  };

  const handleVerHistorialCliente = async (cliente: any) => {
    setClienteSeleccionadoHistorial(cliente);
    const hist = await window.api.historialCliente(cliente.id);
    setHistorialClienteData(hist || { ordenes: [], ventas: [] });
  };

  const handleDesbloquearAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const claveEsperada = String(adminConfig.admin_pin || 'tec20226');
    if (adminPinInput === claveEsperada) {
      setAdminDesbloqueado(true);
      setAdminPinInput('');
    } else {
      alert('Clave incorrecta.');
    }
  };

  const handleGuardarAdmin = async () => {
    await window.api.guardarAdmin({ config: adminConfig, ui: adminUi });
    await cargarTodo();
    alert('Configuración guardada.');
  };

  const handleEliminarRegistro = async (reg: any) => {
    if (!confirm(`¿Eliminar ${reg.codigo}? Esta acción revertirá el inventario asociado.`)) return;
    if (!confirm(`Confirmación final: ¿desea eliminar permanentemente ${reg.codigo}?`)) return;
    await window.api.eliminarRegistroAdmin({ tipo: reg.tipo, id: reg.id, codigo: reg.codigo });
    await cargarTodo();
  };

  const totalEstimadoOrdenUsd =
    Number(manoObra || 0) +
    (modalidad === 'DOMICILIO' ? Number(costoTraslado || 0) : 0) +
    repuestosOrden.reduce((acc, r) => acc + r.precio_unitario_usd * r.cantidad, 0);

  const totalCarritoVentaUsd = carritoVenta.reduce((acc, i) => acc + i.precio_unitario_usd * i.cantidad, 0);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* Encabezado Superior y Tasa */}
      <header className="bg-slate-900 text-white px-6 py-4 shadow flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            {adminConfig.ticket_titulo || 'SERVICIO TÉCNICO ESPECIALIZADO'}
          </h1>
          <p className="text-xs text-slate-300">
            Impresora 58mm (Solo Bs.) • Base Interna USD • Tasa: <strong>Bs. {Number(tasaInfo.tasa_bs).toFixed(2)}</strong> ({tasaInfo.fuente})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSincronizarTasa}
            className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold px-3 py-2 rounded flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sincronizar Tasa
          </button>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="Tasa manual Bs."
            value={tasaManualInput}
            onChange={(e) => setTasaManualInput(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs rounded px-2.5 py-2 w-32"
          />
          <button
            type="button"
            onClick={handleFijarTasaManual}
            className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold px-3 py-2 rounded"
          >
            Fijar
          </button>
        </div>
      </header>

      {/* Navegación de Módulos */}
      <nav className="bg-white border-b border-slate-200 px-6 py-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('registro')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            tab === 'registro' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Search className="w-4 h-4" />
          1. Registro y Buscador
        </button>

        <button
          type="button"
          onClick={() => setTab('nueva_orden')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            tab === 'nueva_orden' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Wrench className="w-4 h-4" />
          2. Nueva Reparación (Local / Domicilio)
        </button>

        <button
          type="button"
          onClick={() => setTab('venta_directa')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            tab === 'venta_directa' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          3. Venta Directa Repuestos
        </button>

        <button
          type="button"
          onClick={() => setTab('inventario')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            tab === 'inventario' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Package className="w-4 h-4" />
          4. Inventario
        </button>

        <button
          type="button"
          onClick={() => setTab('clientes')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            tab === 'clientes' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          5. Clientes Frecuentes
        </button>

        <button
          type="button"
          onClick={() => setTab('admin')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 ${
            tab === 'admin' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          6. Admin & Ticket 58mm
        </button>
      </nav>

      {/* Contenido Principal */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
        {tab === 'registro' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Registro Unificado de Servicios, Reparaciones y Ventas</h2>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar por código, cliente, teléfono o equipo..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase">
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Tipo / Modalidad</th>
                    <th className="py-2.5 px-3">Cliente</th>
                    <th className="py-2.5 px-3">Detalle</th>
                    <th className="py-2.5 px-3 text-right">Ref. USD</th>
                    <th className="py-2.5 px-3 text-right">Total Bs.</th>
                    <th className="py-2.5 px-3">Estado</th>
                    <th className="py-2.5 px-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registros.map((reg) => (
                    <tr key={`${reg.tipo}-${reg.id}`} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-semibold">{reg.codigo}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
                          {reg.tipo} • {reg.subtipo}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium">{reg.cliente}</div>
                        {reg.telefono && <div className="text-xs text-slate-500">{reg.telefono}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{reg.detalle}</td>
                      <td className="py-2.5 px-3 text-right text-slate-500">${Number(reg.total_usd || 0).toFixed(2)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">
                        {fmtBs(Number(reg.total_usd || 0), Number(reg.tasa_bs || tasaInfo.tasa_bs))}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            reg.validada === 1
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {reg.estado}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                        {reg.tipo === 'ORDEN' && reg.validada === 0 && (
                          <button
                            type="button"
                            onClick={() => handleValidarOrden(reg.id)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-2.5 py-1.5 rounded inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Validar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleImprimirRegistro(reg)}
                          className="bg-slate-800 hover:bg-slate-700 text-white text-xs px-2.5 py-1.5 rounded inline-flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          58mm
                        </button>
                        {adminDesbloqueado && (
                          <>
                            {reg.tipo === 'ORDEN' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const det = await window.api.detalleOrden(reg.id);
                                  setOrdenEditando(det?.orden || null);
                                }}
                                className="bg-amber-600 hover:bg-amber-500 text-white text-xs px-2 py-1.5 rounded inline-flex items-center"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleEliminarRegistro(reg)}
                              className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-2 py-1.5 rounded inline-flex items-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                  {registros.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400">
                        No hay registros que coincidan con la búsqueda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {ordenEditando && adminDesbloqueado && (
              <div className="border-t pt-4 mt-4 bg-slate-50 p-4 rounded-lg space-y-3">
                <h3 className="font-bold text-sm">Editar Orden {ordenEditando.codigo_orden} (Administrador)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <input
                    type="text"
                    value={ordenEditando.equipo_descripcion || ''}
                    onChange={(e) => setOrdenEditando({ ...ordenEditando, equipo_descripcion: e.target.value })}
                    className="border rounded p-2"
                    placeholder="Equipo"
                  />
                  <input
                    type="text"
                    value={ordenEditando.tecnico_asignado || ''}
                    onChange={(e) => setOrdenEditando({ ...ordenEditando, tecnico_asignado: e.target.value })}
                    className="border rounded p-2"
                    placeholder="Técnico"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={ordenEditando.total_usd || 0}
                    onChange={(e) => setOrdenEditando({ ...ordenEditando, total_usd: Number(e.target.value) })}
                    className="border rounded p-2"
                    placeholder="Total USD"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await window.api.editarOrdenAdmin(ordenEditando);
                      setOrdenEditando(null);
                      await cargarTodo();
                    }}
                    className="bg-slate-900 text-white text-xs px-4 py-2 rounded"
                  >
                    Guardar Cambios
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrdenEditando(null)}
                    className="bg-slate-200 text-slate-700 text-xs px-4 py-2 rounded"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {tab === 'nueva_orden' && (
          <form onSubmit={handleCrearOrden} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Nueva Orden de Servicio Técnico</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalidad('LOCAL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    modalidad === 'LOCAL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  En Local
                </button>
                <button
                  type="button"
                  onClick={() => setModalidad('DOMICILIO')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    modalidad === 'DOMICILIO' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  A Domicilio
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Cliente</label>
                <select
                  value={clienteIdOrden}
                  onChange={(e) => setClienteIdOrden(e.target.value)}
                  className="border rounded-lg p-2.5 w-full bg-white"
                  required
                >
                  <option value="">Seleccione un cliente...</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} {c.telefono ? `(${c.telefono})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{adminUi.campo_equipo || 'Equipo / Modelo'}</label>
                <input
                  type="text"
                  value={equipoDesc}
                  onChange={(e) => setEquipoDesc(e.target.value)}
                  placeholder="Ej. Laptop HP / Smartphone"
                  className="border rounded-lg p-2.5 w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{adminUi.campo_serial || 'Serial / IMEI'}</label>
                <input
                  type="text"
                  value={serialImei}
                  onChange={(e) => setSerialImei(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{adminUi.campo_tecnico || 'Técnico Asignado'}</label>
                <input
                  type="text"
                  value={tecnicoAsignado}
                  onChange={(e) => setTecnicoAsignado(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Mano de Obra (USD — Campo libre)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Escriba el monto de mano de obra"
                  value={manoObra}
                  onChange={(e) => setManoObra(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Abono Inicial (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={abonoUsd}
                  onChange={(e) => setAbonoUsd(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>

              {modalidad === 'DOMICILIO' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Dirección de Visita</label>
                    <input
                      type="text"
                      value={direccionVisita}
                      onChange={(e) => setDireccionVisita(e.target.value)}
                      className="border rounded-lg p-2.5 w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Punto de Referencia</label>
                    <input
                      type="text"
                      value={referenciaVisita}
                      onChange={(e) => setReferenciaVisita(e.target.value)}
                      className="border rounded-lg p-2.5 w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Costo de Traslado (USD)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={costoTraslado}
                      onChange={(e) => setCostoTraslado(e.target.value)}
                      className="border rounded-lg p-2.5 w-full"
                    />
                  </div>
                </>
              )}

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold mb-1">Falla Reportada / Observaciones</label>
                <input
                  type="text"
                  value={fallaReportada}
                  onChange={(e) => setFallaReportada(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>
            </div>

            {/* Reserva de Repuestos */}
            <div className="border-t pt-4 space-y-3">
              <div className="text-sm font-bold">Repuestos a Reservar (se descuentan al validar la reparación)</div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={repuestoSelId}
                  onChange={(e) => setRepuestoSelId(e.target.value)}
                  className="border rounded-lg p-2 text-sm bg-white flex-1 min-w-[220px]"
                >
                  <option value="">Seleccionar repuesto...</option>
                  {inventario
                    .filter((r) => r.stock_disponible > 0)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nombre} — Disp: {r.stock_disponible} (${Number(r.precio_usd).toFixed(2)})
                      </option>
                    ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={repuestoSelCant}
                  onChange={(e) => setRepuestoSelCant(e.target.value)}
                  className="border rounded-lg p-2 text-sm w-24"
                />
                <button
                  type="button"
                  onClick={agregarRepuestoAOrden}
                  className="bg-slate-800 hover:bg-slate-700 text-white text-sm px-4 py-2 rounded-lg"
                >
                  Reservar
                </button>
              </div>

              {repuestosOrden.length > 0 && (
                <ul className="divide-y border rounded-lg text-sm">
                  {repuestosOrden.map((item) => (
                    <li key={item.repuesto_id} className="px-3 py-2 flex justify-between items-center">
                      <span>
                        {item.nombre} × {item.cantidad}
                      </span>
                      <span className="font-semibold">
                        {fmtBs(item.precio_unitario_usd * item.cantidad, tasaInfo.tasa_bs)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t pt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm">
                Total Estimado: <strong className="text-lg text-emerald-700">{fmtBs(totalEstimadoOrdenUsd, tasaInfo.tasa_bs)}</strong>{' '}
                <span className="text-slate-500">(Ref. ${totalEstimadoOrdenUsd.toFixed(2)})</span>
              </div>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-lg text-sm"
              >
                Registrar Orden y Reservar Repuestos
              </button>
            </div>
          </form>
        )}

        {tab === 'venta_directa' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold">Venta Directa de Repuestos</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <select
                value={clienteIdVenta}
                onChange={(e) => setClienteIdVenta(e.target.value)}
                className="border rounded-lg p-2.5 bg-white"
              >
                <option value="">Cliente Mostrador (Opcional)</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={metodoPagoVenta}
                onChange={(e) => setMetodoPagoVenta(e.target.value)}
                placeholder="Método de pago"
                className="border rounded-lg p-2.5"
              />
              <div className="flex gap-2">
                <select
                  value={ventaRepId}
                  onChange={(e) => setVentaRepId(e.target.value)}
                  className="border rounded-lg p-2.5 bg-white flex-1"
                >
                  <option value="">Repuesto...</option>
                  {inventario
                    .filter((r) => r.stock_disponible > 0)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nombre} (Disp: {r.stock_disponible})
                      </option>
                    ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={ventaRepCant}
                  onChange={(e) => setVentaRepCant(e.target.value)}
                  className="border rounded-lg p-2.5 w-20"
                />
                <button
                  type="button"
                  onClick={handleAgregarCarritoVenta}
                  className="bg-slate-800 text-white px-3 py-2 rounded-lg"
                >
                  +
                </button>
              </div>
            </div>

            <div className="border rounded-lg divide-y text-sm">
              {carritoVenta.map((it) => (
                <div key={it.repuesto_id} className="p-3 flex justify-between">
                  <span>
                    {it.nombre} × {it.cantidad}
                  </span>
                  <span className="font-semibold">{fmtBs(it.precio_unitario_usd * it.cantidad, tasaInfo.tasa_bs)}</span>
                </div>
              ))}
              {carritoVenta.length === 0 && <div className="p-4 text-slate-400 text-center">Carrito vacío.</div>}
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-base font-bold text-emerald-700">
                Total a Cobrar: {fmtBs(totalCarritoVentaUsd, tasaInfo.tasa_bs)}
              </div>
              <button
                type="button"
                onClick={handleCobrarVentaDirecta}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 rounded-lg text-sm"
              >
                Cobrar y Descontar Stock
              </button>
            </div>
          </section>
        )}

        {tab === 'inventario' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Inventario de Repuestos y Productos</h2>
            <form onSubmit={handleGuardarRepuesto} className="grid grid-cols-1 md:grid-cols-6 gap-2.5 text-sm">
              <input
                type="text"
                placeholder="Código"
                value={formRepuesto.codigo}
                onChange={(e) => setFormRepuesto({ ...formRepuesto, codigo: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <input
                type="text"
                placeholder="Nombre del repuesto"
                value={formRepuesto.nombre}
                onChange={(e) => setFormRepuesto({ ...formRepuesto, nombre: e.target.value })}
                className="border rounded-lg p-2 md:col-span-2"
                required
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Precio USD"
                value={formRepuesto.precio_usd}
                onChange={(e) => setFormRepuesto({ ...formRepuesto, precio_usd: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <input
                type="number"
                min="0"
                placeholder="Stock Disp."
                value={formRepuesto.stock_disponible}
                onChange={(e) => setFormRepuesto({ ...formRepuesto, stock_disponible: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg px-3 py-2"
              >
                {formRepuesto.id ? 'Actualizar' : 'Guardar'}
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b text-xs uppercase text-slate-600">
                    <th className="py-2 px-3">Código</th>
                    <th className="py-2 px-3">Nombre</th>
                    <th className="py-2 px-3 text-right">Precio USD</th>
                    <th className="py-2 px-3 text-right">Precio Bs.</th>
                    <th className="py-2 px-3 text-right">Disponible</th>
                    <th className="py-2 px-3 text-right">Reservado</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {inventario.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 px-3 font-mono">{r.codigo}</td>
                      <td className="py-2 px-3 font-medium">{r.nombre}</td>
                      <td className="py-2 px-3 text-right">${Number(r.precio_usd).toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-semibold text-emerald-700">
                        {fmtBs(Number(r.precio_usd), tasaInfo.tasa_bs)}
                      </td>
                      <td className="py-2 px-3 text-right">{r.stock_disponible}</td>
                      <td className="py-2 px-3 text-right text-amber-700">{r.stock_reservado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'clientes' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Clientes Frecuentes e Historial</h2>
            <form onSubmit={handleCrearCliente} className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
              <input
                type="text"
                placeholder="Nombre completo *"
                value={nuevoCliente.nombre}
                onChange={(e) => setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })}
                className="border rounded-lg p-2.5"
                required
              />
              <input
                type="text"
                placeholder="Teléfono"
                value={nuevoCliente.telefono}
                onChange={(e) => setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <input
                type="text"
                placeholder="Cédula / RIF"
                value={nuevoCliente.cedula_rif}
                onChange={(e) => setNuevoCliente({ ...nuevoCliente, cedula_rif: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <button type="submit" className="bg-slate-900 text-white font-semibold rounded-lg px-4 py-2.5">
                Guardar Cliente
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ul className="divide-y border rounded-lg text-sm">
                {clientes.map((c) => (
                  <li key={c.id} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{c.nombre}</div>
                      <div className="text-xs text-slate-500">{c.telefono || 'Sin teléfono'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVerHistorialCliente(c)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded font-medium"
                    >
                      Ver Historial
                    </button>
                  </li>
                ))}
              </ul>

              <div className="border rounded-lg p-4 text-sm bg-slate-50">
                {clienteSeleccionadoHistorial ? (
                  <div className="space-y-2">
                    <div className="font-bold">Historial de {clienteSeleccionadoHistorial.nombre}</div>
                    <div className="text-xs font-semibold text-slate-600">Órdenes ({historialClienteData.ordenes.length})</div>
                    <ul className="space-y-1">
                      {historialClienteData.ordenes.map((o) => (
                        <li key={o.id} className="bg-white p-2 rounded border text-xs">
                          {o.codigo_orden} — {o.equipo_descripcion} ({o.estado}) — {fmtBs(o.total_usd, o.tasa_aplicada_bs)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="text-slate-400 text-center py-8">Seleccione un cliente para consultar su historial.</div>
                )}
              </div>
            </div>
          </section>
        )}

        {tab === 'admin' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              Panel de Administrador y Ticket 58mm
            </h2>

            {!adminDesbloqueado ? (
              <form onSubmit={handleDesbloquearAdmin} className="max-w-sm space-y-3">
                <label className="block text-xs font-semibold">Clave de Administrador</label>
                <input
                  type="password"
                  value={adminPinInput}
                  onChange={(e) => setAdminPinInput(e.target.value)}
                  className="border rounded-lg p-2.5 w-full text-sm"
                  required
                />
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold px-4 py-2.5 rounded-lg inline-flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  Ingresar
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold mb-1">Título del Ticket (58mm)</label>
                  <input
                    type="text"
                    value={adminConfig.ticket_titulo || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, ticket_titulo: e.target.value })}
                    className="border rounded-lg p-2 w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Impresora Térmica 58mm</label>
                  <select
                    value={adminConfig.impresora_nombre || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, impresora_nombre: e.target.value })}
                    className="border rounded-lg p-2 w-full bg-white"
                  >
                    <option value="">Predeterminada del sistema</option>
                    {impresoras.map((p: any) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Subtítulo del Ticket</label>
                  <input
                    type="text"
                    value={adminConfig.ticket_subtitulo || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, ticket_subtitulo: e.target.value })}
                    className="border rounded-lg p-2 w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Teléfono / Datos de Contacto</label>
                  <input
                    type="text"
                    value={adminConfig.ticket_rif_tel || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, ticket_rif_tel: e.target.value })}
                    className="border rounded-lg p-2 w-full"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Pie de Página / Garantía</label>
                  <input
                    type="text"
                    value={adminConfig.ticket_pie || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, ticket_pie: e.target.value })}
                    className="border rounded-lg p-2 w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Nueva Clave de Administrador</label>
                  <input
                    type="password"
                    value={adminConfig.admin_pin || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, admin_pin: e.target.value })}
                    className="border rounded-lg p-2 w-full"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleGuardarAdmin}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-4 py-2 rounded-lg"
                  >
                    Guardar Configuración
                  </button>
                </div>

                {/* Reporte Mensual PDF */}
                <div className="md:col-span-2 border-t pt-4 flex flex-wrap items-center gap-3">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    Reporte Mensual en PDF:
                  </span>
                  <input
                    type="month"
                    value={mesReporte}
                    onChange={(e) => setMesReporte(e.target.value)}
                    className="border p-2 rounded text-sm"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await window.api.generarPdfMesAdmin({ mesAnio: mesReporte });
                      if (res.ok) {
                        alert(`PDF generado en: ${res.ruta}`);
                        await cargarTodo();
                      } else if (res.error !== 'Guardado cancelado') {
                        alert(res.error);
                      }
                    }}
                    className="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 rounded text-sm font-semibold"
                  >
                    Generar PDF del Mes
                  </button>
                </div>

                {/* Respaldo a USB */}
                <div className="md:col-span-2 border-t pt-4 flex flex-wrap items-center gap-3">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <HardDriveDownload className="w-4 h-4" />
                    Respaldo de Base de Datos:
                  </span>
                  <input
                    type="text"
                    placeholder="Ruta de carpeta en USB (ej. E:\\Respaldos_DB)"
                    value={rutaRespaldoUsb}
                    onChange={(e) => setRutaRespaldoUsb(e.target.value)}
                    className="border p-2 rounded text-sm flex-1 min-w-[220px]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!rutaRespaldoUsb.trim()) return alert('Indique la carpeta destino.');
                      const res = await window.api.respaldarDb(rutaRespaldoUsb.trim());
                      if (res.ok) alert(`Respaldo creado en: ${res.destino}`);
                    }}
                    className="bg-sky-700 hover:bg-sky-600 text-white px-4 py-2 rounded text-sm font-semibold"
                  >
                    Respaldar Ahora
                  </button>
                </div>

                {/* Auditoría */}
                <div className="md:col-span-2 border-t pt-4">
                  <div className="font-bold text-sm mb-2">Auditoría Reciente</div>
                  <ul className="divide-y border rounded-lg text-xs max-h-48 overflow-y-auto">
                    {auditoria.map((a) => (
                      <li key={a.id} className="p-2 flex justify-between">
                        <span>
                          <strong>{a.accion}</strong> en {a.tabla} ({a.registro_id}) — {a.detalle}
                        </span>
                        <span className="text-slate-400">{String(a.fecha_hora).slice(0, 16)}</span>
                      </li>
                    ))}
                    {auditoria.length === 0 && <li className="p-3 text-slate-400">Sin eventos registrados.</li>}
                  </ul>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
