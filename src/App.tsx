import React, { useEffect, useRef, useState } from 'react';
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
  Lock,
  Calendar,
  ClipboardList,
  Tv,
  Stethoscope,
  DollarSign,
  Truck,
  Receipt,
  IdCard,
  MessageCircle
} from 'lucide-react';

declare global {
  interface Window {
    api: any;
  }
}

type TabKey =
  | 'registro'
  | 'nueva_orden'
  | 'citas'
  | 'presupuestos'
  | 'electrodomesticos'
  | 'venta_directa'
  | 'facturas'
  | 'finanzas'
  | 'compras_inv'
  | 'clientes'
  | 'admin';

const fmtBs = (montoUsd: number, tasa: number) => {
  const val = Number(montoUsd || 0) * Number(tasa || 0);
  return `Bs. ${val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function App() {
  const [tab, setTab] = useState<TabKey>('registro');
  const [aviso, setAviso] = useState<string>('');
  const [tasaInfo, setTasaInfo] = useState<{ tasa_bs: number; fuente: string }>({ tasa_bs: 50, fuente: 'INICIAL' });
  const [tasaManualInput, setTasaManualInput] = useState('');

  const [registros, setRegistros] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState('');

  const [clientes, setClientes] = useState<any[]>([]);
  const [clienteSeleccionadoHistorial, setClienteSeleccionadoHistorial] = useState<any>(null);
  const [historialClienteData, setHistorialClienteData] = useState<{ ordenes: any[]; ventas: any[]; equipos: any[]; facturas: any[] }>({
    ordenes: [],
    ventas: [],
    equipos: [],
    facturas: []
  });
  const [nuevoCliente, setNuevoCliente] = useState({ nombre: '', telefono: '', cedula_rif: '', direccion: '', notas: '' });

  // Electrodomésticos
  const [equipos, setEquipos] = useState<any[]>([]);
  const [nuevoEquipo, setNuevoEquipo] = useState({
    cliente_id: '',
    tipo_equipo: '',
    marca: '',
    modelo: '',
    serial_equipo: '',
    notas: ''
  });

  // Citas
  const [citas, setCitas] = useState<any[]>([]);
  const [nuevaCita, setNuevaCita] = useState({
    cliente_id: '',
    electrodomestico_id: '',
    fecha_hora: '',
    modalidad: 'DOMICILIO' as 'LOCAL' | 'DOMICILIO',
    direccion_visita: '',
    motivo: ''
  });

  // Presupuestos
  const [presupuestos, setPresupuestos] = useState<any[]>([]);
  const [nuevoPresupuesto, setNuevoPresupuesto] = useState({
    cliente_id: '',
    electrodomestico_id: '',
    equipo_resumen: '',
    falla_detectada: '',
    diagnostico_tecnico: '',
    mano_obra_usd: '',
    repuestos_usd: '',
    traslado_usd: ''
  });

  // Facturas
  const [facturas, setFacturas] = useState<any[]>([]);
  const [nuevaFactura, setNuevaFactura] = useState({
    numero_factura: '',
    cliente_id: '',
    referencia_codigo: '',
    concepto: '',
    subtotal_usd: '',
    impuesto_pct: '0'
  });

  // Inventario, Servicios, Proveedores, Compras
  const [inventario, setInventario] = useState<any[]>([]);
  const [formRepuesto, setFormRepuesto] = useState({
    id: 0,
    codigo: '',
    nombre: '',
    categoria: 'Repuesto de Electrodoméstico',
    precio_usd: '',
    stock_disponible: '',
    stock_minimo: '1'
  });

  const [servicios, setServicios] = useState<any[]>([]);
  const [nuevoServicio, setNuevoServicio] = useState({
    codigo: '',
    nombre: '',
    categoria: 'Electrodomésticos',
    precio_base_usd: '',
    comision_pct: ''
  });

  const [proveedores, setProveedores] = useState<any[]>([]);
  const [nuevoProveedor, setNuevoProveedor] = useState({ nombre: '', telefono: '', rif: '', contacto: '', notas: '' });

  const [compras, setCompras] = useState<any[]>([]);
  const [nuevaCompra, setNuevaCompra] = useState({ proveedor_id: '', repuesto_id: '', cantidad: '1', costo_unitario_usd: '' });

  // Finanzas
  const [pagos, setPagos] = useState<any[]>([]);
  const [nuevoPago, setNuevoPago] = useState({
    referencia_codigo: '',
    cliente_id: '',
    monto_usd: '',
    metodo_pago: 'Pago Móvil',
    tipo_registro: 'ABONO',
    nota: ''
  });

  const [gastos, setGastos] = useState<any[]>([]);
  const [nuevoGasto, setNuevoGasto] = useState({ concepto: '', categoria: 'Operativo', monto_usd: '' });

  const [ordenes, setOrdenes] = useState<any[]>([]);
  const [diagnosticoSelId, setDiagnosticoSelId] = useState('');
  const [diagnosticoTexto, setDiagnosticoTexto] = useState('');
  const [diagnosticoEstado, setDiagnosticoEstado] = useState('EN DIAGNÓSTICO');

  // Nueva Orden
  const [clienteIdOrden, setClienteIdOrden] = useState('');
  const [equipoIdOrden, setEquipoIdOrden] = useState('');
  const [modalidad, setModalidad] = useState<'LOCAL' | 'DOMICILIO'>('LOCAL');
  const [equipoDesc, setEquipoDesc] = useState('');
  const [serialImei, setSerialImei] = useState('');
  const [fallaReportada, setFallaReportada] = useState('');
  const [diagnosticoInicial, setDiagnosticoInicial] = useState('');
  const [tecnicoAsignado, setTecnicoAsignado] = useState('');
  const [comisionPctOrden, setComisionPctOrden] = useState('');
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
  const [abonoVentaUsd, setAbonoVentaUsd] = useState('');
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

  const adminInputRef = useRef<HTMLInputElement>(null);

  const notificar = (msg: string) => {
    setAviso(msg);
  };

  const cargarTodo = async () => {
    if (!window.api) return;
    const [
      tasa, cli, inv, reg, adm, prts,
      eqs, cts, pres, servs, provs, cmps, pgs, gsts, ords, facs
    ] = await Promise.all([
      window.api.obtenerTasa(),
      window.api.listarClientes(),
      window.api.listarInventario(),
      window.api.buscarRegistro(busqueda),
      window.api.obtenerAdmin(),
      window.api.listarImpresoras(),
      window.api.listarElectrodomesticos(),
      window.api.listarCitas(),
      window.api.listarPresupuestos(),
      window.api.listarServicios(),
      window.api.listarProveedores(),
      window.api.listarCompras(),
      window.api.listarPagos(),
      window.api.listarGastos(),
      window.api.listarOrdenes(),
      window.api.listarFacturas()
    ]);

    if (tasa) setTasaInfo(tasa);
    setClientes(cli || []);
    setInventario(inv || []);
    setRegistros(reg || []);
    setEquipos(eqs || []);
    setCitas(cts || []);
    setPresupuestos(pres || []);
    setServicios(servs || []);
    setProveedores(provs || []);
    setCompras(cmps || []);
    setPagos(pgs || []);
    setGastos(gsts || []);
    setOrdenes(ords || []);
    setFacturas(facs || []);

    if (adm) {
      setAdminConfig(adm.config || {});
      setAdminUi(adm.ui || {});
      setAuditoria(adm.auditoria || []);
    }
    setImpresoras(prts || []);
  };

  useEffect(() => {
    cargarTodo();
    if (window.api?.enfocarVentana) {
      window.api.enfocarVentana();
    }
  }, []);

  useEffect(() => {
    if (!window.api) return;
    window.api.buscarRegistro(busqueda).then((res: any[]) => setRegistros(res || []));
  }, [busqueda]);

  const handleSincronizarTasa = async () => {
    const res = await window.api.sincronizarTasaOficial();
    if (res.ok) {
      await cargarTodo();
      notificar(`Tasa oficial actualizada: Bs. ${Number(res.tasa).toFixed(2)}`);
    } else {
      notificar(res.error || 'No se pudo consultar la tasa oficial.');
    }
  };

  const handleFijarTasaManual = async () => {
    const num = Number(tasaManualInput);
    if (!num || num <= 0) return notificar('Ingrese una tasa válida mayor a 0.');
    await window.api.actualizarTasaManual({ tasa_bs: num, fuente: 'MANUAL' });
    setTasaManualInput('');
    await cargarTodo();
    notificar(`Tasa manual fijada en Bs. ${num.toFixed(2)}.`);
  };

  const agregarRepuestoAOrden = () => {
    const item = inventario.find((r) => String(r.id) === String(repuestoSelId));
    const cant = Math.max(1, Number(repuestoSelCant || 1));
    if (!item) return;
    if (cant > item.stock_disponible) {
      return notificar(`Stock disponible insuficiente (${item.stock_disponible} disponibles).`);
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
      return notificar('Seleccione un cliente y describa el electrodoméstico.');
    }
    const creada = await window.api.crearOrden({
      cliente_id: Number(clienteIdOrden),
      electrodomestico_id: equipoIdOrden ? Number(equipoIdOrden) : null,
      modalidad,
      equipo_descripcion: equipoDesc.trim(),
      serial_imei: serialImei.trim(),
      falla_reportada: fallaReportada.trim(),
      diagnostico_tecnico: diagnosticoInicial.trim(),
      tecnico_asignado: tecnicoAsignado.trim(),
      comision_pct: Number(comisionPctOrden || 0),
      direccion_visita: modalidad === 'DOMICILIO' ? direccionVisita.trim() : '',
      referencia_visita: modalidad === 'DOMICILIO' ? referenciaVisita.trim() : '',
      costo_traslado_usd: modalidad === 'DOMICILIO' ? Number(costoTraslado || 0) : 0,
      mano_obra_usd: Number(manoObra || 0),
      abono_usd: Number(abonoUsd || 0),
      metodo_pago: 'Efectivo / Pago Móvil',
      tasa_aplicada_bs: Number(tasaInfo.tasa_bs),
      repuestos: repuestosOrden
    });

    setClienteIdOrden('');
    setEquipoIdOrden('');
    setEquipoDesc('');
    setSerialImei('');
    setFallaReportada('');
    setDiagnosticoInicial('');
    setTecnicoAsignado('');
    setComisionPctOrden('');
    setDireccionVisita('');
    setReferenciaVisita('');
    setCostoTraslado('');
    setManoObra('');
    setAbonoUsd('');
    setRepuestosOrden([]);
    await cargarTodo();
    setTab('registro');
    notificar(`Orden ${creada.codigo_orden} registrada. Repuestos reservados hasta validar.`);
  };

  const handleValidarOrden = async (id: number) => {
    const res = await window.api.validarReparacion(id);
    if (res.ok) {
      await cargarTodo();
      notificar('Reparación validada y repuestos descontados del inventario.');
    } else {
      notificar(res.error || 'No se pudo validar la reparación.');
    }
  };

  const handleImprimirRegistro = async (reg: any) => {
    const tasaReg = Number(reg.tasa_bs || tasaInfo.tasa_bs);
    const totalBsTexto = fmtBs(Number(reg.total_usd || 0), tasaReg);
    const titulo = adminConfig.ticket_titulo || 'SERVICIO TÉCNICO DE ELECTRODOMÉSTICOS';
    const subtitulo = adminConfig.ticket_subtitulo || 'NOTA DE ENTREGA / COMPROBANTE DE SERVICIO (58MM)';
    const contacto = adminConfig.ticket_rif_tel || '';
    const pie = adminConfig.ticket_pie || '';
    const mostrarTasa = adminConfig.ticket_mostrar_tasa === '1';
    const tallerId = adminConfig.taller_erp_id || 'TALLER-001';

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
      <div class="center" style="font-size:9px;">ID: ${tallerId}</div>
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
    notificar(res?.ok ? `Ticket ${reg.codigo} impreso.` : (res?.error || 'Enviado a cola de impresión.'));
  };

  const handleAgregarCarritoVenta = () => {
    const item = inventario.find((r) => String(r.id) === String(ventaRepId));
    const cant = Math.max(1, Number(ventaRepCant || 1));
    if (!item) return;
    if (cant > item.stock_disponible) {
      return notificar(`Stock disponible insuficiente (${item.stock_disponible}).`);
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
    if (carritoVenta.length === 0) return notificar('Agregue al menos un repuesto a la venta.');
    const totalCalc = carritoVenta.reduce((acc, i) => acc + i.precio_unitario_usd * i.cantidad, 0);
    const creada = await window.api.crearVentaDirecta({
      cliente_id: clienteIdVenta ? Number(clienteIdVenta) : null,
      metodo_pago: metodoPagoVenta,
      abono_usd: abonoVentaUsd !== '' ? Number(abonoVentaUsd) : totalCalc,
      tasa_aplicada_bs: Number(tasaInfo.tasa_bs),
      items: carritoVenta
    });
    setCarritoVenta([]);
    setClienteIdVenta('');
    setAbonoVentaUsd('');
    await cargarTodo();
    setTab('registro');
    notificar(`Venta ${creada.codigo_venta} registrada y stock descontado.`);
  };

  const handleGuardarRepuesto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formRepuesto.codigo.trim() || !formRepuesto.nombre.trim()) return;
    await window.api.guardarInventario({
      id: formRepuesto.id || undefined,
      codigo: formRepuesto.codigo.trim(),
      nombre: formRepuesto.nombre.trim(),
      categoria: formRepuesto.categoria.trim() || 'Repuesto de Electrodoméstico',
      precio_usd: Number(formRepuesto.precio_usd || 0),
      stock_disponible: Number(formRepuesto.stock_disponible || 0),
      stock_minimo: Number(formRepuesto.stock_minimo || 1)
    });
    setFormRepuesto({ id: 0, codigo: '', nombre: '', categoria: 'Repuesto de Electrodoméstico', precio_usd: '', stock_disponible: '', stock_minimo: '1' });
    await cargarTodo();
    notificar('Repuesto guardado en inventario.');
  };

  const handleCrearCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoCliente.nombre.trim()) return;
    await window.api.crearCliente(nuevoCliente);
    setNuevoCliente({ nombre: '', telefono: '', cedula_rif: '', direccion: '', notas: '' });
    await cargarTodo();
    notificar('Cliente registrado.');
  };

  const handleVerHistorialCliente = async (cliente: any) => {
    setClienteSeleccionadoHistorial(cliente);
    const hist = await window.api.historialCliente(cliente.id);
    setHistorialClienteData(hist || { ordenes: [], ventas: [], equipos: [], facturas: [] });
  };

  const abrirWhatsAppCliente = (reg: any) => {
    const limpio = String(reg.telefono || '').replace(/\D/g, '');
    if (!limpio) {
      return notificar('El cliente no tiene teléfono registrado.');
    }
    const texto = encodeURIComponent(
      `Hola ${reg.cliente}, le saludamos de ${adminConfig.ticket_titulo || 'Servicio Técnico'}. Su registro ${reg.codigo} (${reg.detalle}) está en estado: ${reg.estado}. Total: ${fmtBs(Number(reg.total_usd || 0), Number(reg.tasa_bs || tasaInfo.tasa_bs))}.`
    );
    window.open(`https://wa.me/${limpio}?text=${texto}`, '_blank');
  };

  const handleDesbloquearAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const claveEsperada = String(adminConfig.admin_pin || 'tec2026');
    if (adminPinInput === claveEsperada) {
      setAdminDesbloqueado(true);
      setAdminPinInput('');
      notificar('Panel de administrador desbloqueado.');
    } else {
      setAdminPinInput('');
      notificar('Clave de administrador incorrecta.');
      setTimeout(() => {
        adminInputRef.current?.focus();
      }, 0);
    }
  };

  const handleGuardarAdmin = async () => {
    await window.api.guardarAdmin({ config: adminConfig, ui: adminUi });
    await cargarTodo();
    notificar('Configuración y TallERP ID guardados.');
  };

  const handleEliminarRegistro = async (reg: any) => {
    await window.api.eliminarRegistroAdmin({ tipo: reg.tipo, id: reg.id, codigo: reg.codigo });
    await cargarTodo();
    notificar(`Registro ${reg.codigo} eliminado y reversión de inventario aplicada.`);
  };

  const totalEstimadoOrdenUsd =
    Number(manoObra || 0) +
    (modalidad === 'DOMICILIO' ? Number(costoTraslado || 0) : 0) +
    repuestosOrden.reduce((acc, r) => acc + r.precio_unitario_usd * r.cantidad, 0);

  const totalCarritoVentaUsd = carritoVenta.reduce((acc, i) => acc + i.precio_unitario_usd * i.cantidad, 0);
  const totalPagosUsd = pagos.reduce((acc, p) => acc + Number(p.monto_usd || 0), 0);
  const totalGastosUsd = gastos.reduce((acc, g) => acc + Number(g.monto_usd || 0), 0);

  const subFac = Number(nuevaFactura.subtotal_usd || 0);
  const impFac = Number(nuevaFactura.impuesto_pct || 0);
  const totalNuevaFacturaUsd = subFac + (subFac * impFac) / 100;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <header className="bg-slate-900 text-white px-6 py-4 shadow flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">
              {adminConfig.ticket_titulo || 'SERVICIO TÉCNICO DE ELECTRODOMÉSTICOS'}
            </h1>
            <span className="text-[11px] bg-slate-800 border border-slate-700 px-2 py-0.5 rounded font-mono text-sky-300 inline-flex items-center gap-1">
              <IdCard className="w-3 h-3" /> {adminConfig.taller_erp_id || 'TALLER-001'}
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-0.5">
            Impresora 58mm (Solo Bs.) • Tasa: <strong>Bs. {Number(tasaInfo.tasa_bs).toFixed(2)}</strong> ({tasaInfo.fuente})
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

      <nav className="bg-white border-b border-slate-200 px-6 py-2.5 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTab('registro')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'registro' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Search className="w-3.5 h-3.5" /> Órdenes y Diagnósticos
        </button>
        <button type="button" onClick={() => setTab('nueva_orden')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'nueva_orden' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Wrench className="w-3.5 h-3.5" /> Nueva Orden
        </button>
        <button type="button" onClick={() => setTab('citas')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'citas' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Calendar className="w-3.5 h-3.5" /> Citas
        </button>
        <button type="button" onClick={() => setTab('presupuestos')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'presupuestos' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <ClipboardList className="w-3.5 h-3.5" /> Presupuestos
        </button>
        <button type="button" onClick={() => setTab('electrodomesticos')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'electrodomesticos' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Tv className="w-3.5 h-3.5" /> Electrodomésticos
        </button>
        <button type="button" onClick={() => setTab('venta_directa')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'venta_directa' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <ShoppingBag className="w-3.5 h-3.5" /> Punto de Venta
        </button>
        <button type="button" onClick={() => setTab('facturas')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'facturas' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Receipt className="w-3.5 h-3.5" /> Facturas
        </button>
        <button type="button" onClick={() => setTab('finanzas')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'finanzas' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <DollarSign className="w-3.5 h-3.5" /> Pagos, Gastos y Servicios
        </button>
        <button type="button" onClick={() => setTab('compras_inv')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'compras_inv' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Package className="w-3.5 h-3.5" /> Repuestos y Compras
        </button>
        <button type="button" onClick={() => setTab('clientes')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'clientes' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <Users className="w-3.5 h-3.5" /> Clientes
        </button>
        <button type="button" onClick={() => setTab('admin')} className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 ${tab === 'admin' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
          <ShieldCheck className="w-3.5 h-3.5" /> Admin & Ticket 58mm
        </button>
      </nav>

      {aviso && (
        <div className="bg-sky-50 border-b border-sky-200 px-6 py-2 text-xs text-sky-900 flex items-center justify-between">
          <span>{aviso}</span>
          <button type="button" onClick={() => setAviso('')} className="font-bold text-sky-700 px-2">
            Cerrar
          </button>
        </div>
      )}

      <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
        {tab === 'registro' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Órdenes de Servicio, Diagnósticos y Ventas</h2>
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
                    <th className="py-2.5 px-3">Electrodoméstico / Detalle</th>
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
                            reg.validada === 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {reg.estado}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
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
                          onClick={() => abrirWhatsAppCliente(reg)}
                          title="Enviar mensaje por WhatsApp"
                          className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-2 py-1.5 rounded inline-flex items-center"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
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

            {ordenes.length > 0 && (
              <div className="border-t pt-4 space-y-2">
                <h3 className="text-sm font-bold flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4" /> Diagnóstico Técnico de Orden
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-sm">
                  <select
                    value={diagnosticoSelId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setDiagnosticoSelId(id);
                      const found = ordenes.find((o) => String(o.id) === id);
                      if (found) {
                        setDiagnosticoTexto(found.diagnostico_tecnico || '');
                        setDiagnosticoEstado(found.estado || 'EN DIAGNÓSTICO');
                      }
                    }}
                    className="border rounded-lg p-2 bg-white"
                  >
                    <option value="">Seleccionar orden...</option>
                    {ordenes.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.codigo_orden} — {o.equipo_descripcion}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Diagnóstico técnico del electrodoméstico"
                    value={diagnosticoTexto}
                    onChange={(e) => setDiagnosticoTexto(e.target.value)}
                    className="border rounded-lg p-2 md:col-span-2"
                  />
                  <div className="flex gap-2">
                    <select
                      value={diagnosticoEstado}
                      onChange={(e) => setDiagnosticoEstado(e.target.value)}
                      className="border rounded-lg p-2 bg-white flex-1"
                    >
                      <option value="EN DIAGNÓSTICO">{adminUi.area_diagnostico || 'En Diagnóstico'}</option>
                      <option value="EN REPARACIÓN">{adminUi.area_reparacion || 'En Reparación'}</option>
                      <option value="ENTREGADO">{adminUi.area_entregado || 'Entregado'}</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!diagnosticoSelId) return notificar('Seleccione una orden.');
                        await window.api.guardarDiagnostico({
                          id: Number(diagnosticoSelId),
                          diagnostico_tecnico: diagnosticoTexto,
                          estado: diagnosticoEstado
                        });
                        await cargarTodo();
                        notificar('Diagnóstico guardado.');
                      }}
                      className="bg-slate-900 text-white text-xs px-3 rounded-lg font-semibold"
                    >
                      Guardar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {ordenEditando && adminDesbloqueado && (
              <div className="border-t pt-4 mt-4 bg-slate-50 p-4 rounded-lg space-y-3">
                <h3 className="font-bold text-sm">Editar Orden {ordenEditando.codigo_orden} (Administrador)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <input
                    type="text"
                    value={ordenEditando.equipo_descripcion || ''}
                    onChange={(e) => setOrdenEditando({ ...ordenEditando, equipo_descripcion: e.target.value })}
                    className="border rounded p-2"
                    placeholder="Electrodoméstico"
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
                      notificar('Orden actualizada.');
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
              <h2 className="text-lg font-bold">Nueva Orden de Servicio de Electrodomésticos</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalidad('LOCAL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    modalidad === 'LOCAL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  En Taller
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
                <label className="block text-xs font-semibold mb-1">Electrodoméstico Registrado (Opcional)</label>
                <select
                  value={equipoIdOrden}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEquipoIdOrden(val);
                    const eq = equipos.find((x) => String(x.id) === val);
                    if (eq) {
                      setEquipoDesc(`${eq.tipo_equipo} ${eq.marca || ''} ${eq.modelo || ''}`.trim());
                      setSerialImei(eq.serial_equipo || '');
                    }
                  }}
                  className="border rounded-lg p-2.5 w-full bg-white"
                >
                  <option value="">Escribir manualmente...</option>
                  {equipos.map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.tipo_equipo} — {eq.marca} {eq.modelo} ({eq.cliente_nombre})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{adminUi.campo_equipo || 'Electrodoméstico / Marca / Modelo'}</label>
                <input
                  type="text"
                  value={equipoDesc}
                  onChange={(e) => setEquipoDesc(e.target.value)}
                  placeholder="Ej. Nevera LG / Lavadora Samsung"
                  className="border rounded-lg p-2.5 w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{adminUi.campo_serial || 'Serial / Código de Equipo'}</label>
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
                <label className="block text-xs font-semibold mb-1">Comisión Técnico (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="0"
                  value={comisionPctOrden}
                  onChange={(e) => setComisionPctOrden(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Mano de Obra (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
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

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">Falla Reportada por el Cliente</label>
                <input
                  type="text"
                  value={fallaReportada}
                  onChange={(e) => setFallaReportada(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Diagnóstico Inicial</label>
                <input
                  type="text"
                  value={diagnosticoInicial}
                  onChange={(e) => setDiagnosticoInicial(e.target.value)}
                  className="border rounded-lg p-2.5 w-full"
                />
              </div>
            </div>

            <div className="border-t pt-4 space-y-3">
              <div className="text-sm font-bold">Repuestos a Reservar (se descuentan al validar)</div>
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
                      <span>{item.nombre} × {item.cantidad}</span>
                      <span className="font-semibold">{fmtBs(item.precio_unitario_usd * item.cantidad, tasaInfo.tasa_bs)}</span>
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

        {tab === 'citas' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Agenda de Citas (Taller y Domicilio)</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevaCita.cliente_id || !nuevaCita.fecha_hora) return;
                await window.api.crearCita(nuevaCita);
                setNuevaCita({ cliente_id: '', electrodomestico_id: '', fecha_hora: '', modalidad: 'DOMICILIO', direccion_visita: '', motivo: '' });
                await cargarTodo();
                notificar('Cita agendada.');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm"
            >
              <select
                value={nuevaCita.cliente_id}
                onChange={(e) => setNuevaCita({ ...nuevaCita, cliente_id: e.target.value })}
                className="border rounded-lg p-2.5 bg-white"
                required
              >
                <option value="">Cliente *</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input
                type="datetime-local"
                value={nuevaCita.fecha_hora}
                onChange={(e) => setNuevaCita({ ...nuevaCita, fecha_hora: e.target.value })}
                className="border rounded-lg p-2.5"
                required
              />
              <select
                value={nuevaCita.modalidad}
                onChange={(e) => setNuevaCita({ ...nuevaCita, modalidad: e.target.value as 'LOCAL' | 'DOMICILIO' })}
                className="border rounded-lg p-2.5 bg-white"
              >
                <option value="DOMICILIO">A Domicilio</option>
                <option value="LOCAL">En Taller</option>
              </select>
              <input
                type="text"
                placeholder="Dirección de visita"
                value={nuevaCita.direccion_visita}
                onChange={(e) => setNuevaCita({ ...nuevaCita, direccion_visita: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <input
                type="text"
                placeholder="Motivo / Electrodoméstico"
                value={nuevaCita.motivo}
                onChange={(e) => setNuevaCita({ ...nuevaCita, motivo: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <button type="submit" className="bg-slate-900 text-white font-semibold rounded-lg px-4 py-2.5">
                Agendar Cita
              </button>
            </form>

            <div className="divide-y border rounded-lg text-sm">
              {citas.map((ct) => (
                <div key={ct.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold mr-2">{ct.codigo_cita}</span>
                    <strong>{ct.cliente_nombre}</strong> — {ct.motivo || 'Revisión de electrodoméstico'} ({ct.modalidad})
                    <div className="text-xs text-slate-500">{ct.fecha_hora} {ct.direccion_visita ? `• ${ct.direccion_visita}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-slate-100 font-semibold">{ct.estado}</span>
                    {adminDesbloqueado && (
                      <button
                        type="button"
                        onClick={async () => {
                          await window.api.eliminarCita(ct.id);
                          await cargarTodo();
                        }}
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {citas.length === 0 && <div className="p-4 text-slate-400 text-center">No hay citas registradas.</div>}
            </div>
          </section>
        )}

        {tab === 'presupuestos' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Presupuestos de Reparación</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevoPresupuesto.cliente_id || !nuevoPresupuesto.equipo_resumen.trim()) return;
                await window.api.crearPresupuesto({
                  ...nuevoPresupuesto,
                  tasa_aplicada_bs: Number(tasaInfo.tasa_bs)
                });
                setNuevoPresupuesto({
                  cliente_id: '',
                  electrodomestico_id: '',
                  equipo_resumen: '',
                  falla_detectada: '',
                  diagnostico_tecnico: '',
                  mano_obra_usd: '',
                  repuestos_usd: '',
                  traslado_usd: ''
                });
                await cargarTodo();
                notificar('Presupuesto creado.');
              }}
              className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm"
            >
              <select
                value={nuevoPresupuesto.cliente_id}
                onChange={(e) => setNuevoPresupuesto({ ...nuevoPresupuesto, cliente_id: e.target.value })}
                className="border rounded-lg p-2.5 bg-white"
                required
              >
                <option value="">Cliente *</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input
                type="text"
                placeholder="Electrodoméstico *"
                value={nuevoPresupuesto.equipo_resumen}
                onChange={(e) => setNuevoPresupuesto({ ...nuevoPresupuesto, equipo_resumen: e.target.value })}
                className="border rounded-lg p-2.5"
                required
              />
              <input
                type="number"
                step="0.01"
                placeholder="Mano de obra USD"
                value={nuevoPresupuesto.mano_obra_usd}
                onChange={(e) => setNuevoPresupuesto({ ...nuevoPresupuesto, mano_obra_usd: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Repuestos USD"
                value={nuevoPresupuesto.repuestos_usd}
                onChange={(e) => setNuevoPresupuesto({ ...nuevoPresupuesto, repuestos_usd: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <input
                type="text"
                placeholder="Diagnóstico / Falla"
                value={nuevoPresupuesto.diagnostico_tecnico}
                onChange={(e) => setNuevoPresupuesto({ ...nuevoPresupuesto, diagnostico_tecnico: e.target.value })}
                className="border rounded-lg p-2.5 md:col-span-3"
              />
              <button type="submit" className="bg-slate-900 text-white font-semibold rounded-lg px-4 py-2.5">
                Crear Presupuesto
              </button>
            </form>

            <div className="divide-y border rounded-lg text-sm">
              {presupuestos.map((p) => (
                <div key={p.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold mr-2">{p.codigo_presupuesto}</span>
                    <strong>{p.cliente_nombre}</strong> — {p.equipo_resumen} ({p.estado})
                    <div className="text-xs text-emerald-700 font-semibold">{fmtBs(p.total_usd, p.tasa_aplicada_bs)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.estado === 'PENDIENTE' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await window.api.convertirPresupuestoAOrden(p.id);
                          if (res.ok) {
                            await cargarTodo();
                            notificar(`Convertido a orden ${res.codigo_orden}.`);
                          }
                        }}
                        className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded font-semibold"
                      >
                        Convertir en Orden
                      </button>
                    )}
                    {adminDesbloqueado && (
                      <button
                        type="button"
                        onClick={async () => {
                          await window.api.eliminarPresupuesto(p.id);
                          await cargarTodo();
                        }}
                        className="text-rose-600 hover:text-rose-800 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {presupuestos.length === 0 && <div className="p-4 text-slate-400 text-center">No hay presupuestos registrados.</div>}
            </div>
          </section>
        )}

        {tab === 'electrodomesticos' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Electrodomésticos Registrados por Cliente</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevoEquipo.cliente_id || !nuevoEquipo.tipo_equipo.trim()) return;
                await window.api.crearElectrodomestico(nuevoEquipo);
                setNuevoEquipo({ cliente_id: '', tipo_equipo: '', marca: '', modelo: '', serial_equipo: '', notas: '' });
                await cargarTodo();
                notificar('Electrodoméstico registrado.');
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-3 text-sm"
            >
              <select
                value={nuevoEquipo.cliente_id}
                onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, cliente_id: e.target.value })}
                className="border rounded-lg p-2.5 bg-white"
                required
              >
                <option value="">Cliente *</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input
                type="text"
                placeholder="Tipo (Nevera, Lavadora...)"
                value={nuevoEquipo.tipo_equipo}
                onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, tipo_equipo: e.target.value })}
                className="border rounded-lg p-2.5"
                required
              />
              <input
                type="text"
                placeholder="Marca"
                value={nuevoEquipo.marca}
                onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, marca: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <input
                type="text"
                placeholder="Modelo / Serial"
                value={nuevoEquipo.modelo}
                onChange={(e) => setNuevoEquipo({ ...nuevoEquipo, modelo: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <button type="submit" className="bg-slate-900 text-white font-semibold rounded-lg px-4 py-2.5">
                Registrar Equipo
              </button>
            </form>

            <div className="divide-y border rounded-lg text-sm">
              {equipos.map((eq) => (
                <div key={eq.id} className="p-3 flex justify-between items-center">
                  <div>
                    <strong>{eq.tipo_equipo}</strong> {eq.marca} {eq.modelo}
                    <div className="text-xs text-slate-500">Cliente: {eq.cliente_nombre} {eq.serial_equipo ? `• Serial: ${eq.serial_equipo}` : ''}</div>
                  </div>
                  {adminDesbloqueado && (
                    <button
                      type="button"
                      onClick={async () => {
                        await window.api.eliminarElectrodomestico(eq.id);
                        await cargarTodo();
                      }}
                      className="text-rose-600 hover:text-rose-800 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              {equipos.length === 0 && <div className="p-4 text-slate-400 text-center">No hay electrodomésticos registrados.</div>}
            </div>
          </section>
        )}

        {tab === 'venta_directa' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold">Punto de Venta Directa de Repuestos</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
              <select
                value={clienteIdVenta}
                onChange={(e) => setClienteIdVenta(e.target.value)}
                className="border rounded-lg p-2.5 bg-white"
              >
                <option value="">Cliente Mostrador (Opcional)</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input
                type="text"
                value={metodoPagoVenta}
                onChange={(e) => setMetodoPagoVenta(e.target.value)}
                placeholder="Método de pago"
                className="border rounded-lg p-2.5"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Abono / Pago recibido USD"
                value={abonoVentaUsd}
                onChange={(e) => setAbonoVentaUsd(e.target.value)}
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
                  className="border rounded-lg p-2.5 w-16"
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
                  <span>{it.nombre} × {it.cantidad}</span>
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

        {tab === 'facturas' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Facturas y Comprobantes</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevaFactura.concepto.trim() || !nuevaFactura.subtotal_usd) return;
                await window.api.crearFactura({
                  ...nuevaFactura,
                  tasa_aplicada_bs: Number(tasaInfo.tasa_bs)
                });
                setNuevaFactura({ numero_factura: '', cliente_id: '', referencia_codigo: '', concepto: '', subtotal_usd: '', impuesto_pct: '0' });
                await cargarTodo();
                notificar('Factura registrada.');
              }}
              className="grid grid-cols-1 md:grid-cols-6 gap-2.5 text-sm"
            >
              <input
                type="text"
                placeholder="N° Factura (auto)"
                value={nuevaFactura.numero_factura}
                onChange={(e) => setNuevaFactura({ ...nuevaFactura, numero_factura: e.target.value })}
                className="border rounded-lg p-2.5"
              />
              <select
                value={nuevaFactura.cliente_id}
                onChange={(e) => setNuevaFactura({ ...nuevaFactura, cliente_id: e.target.value })}
                className="border rounded-lg p-2.5 bg-white"
              >
                <option value="">Cliente...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input
                type="text"
                placeholder="Concepto / Servicio *"
                value={nuevaFactura.concepto}
                onChange={(e) => setNuevaFactura({ ...nuevaFactura, concepto: e.target.value })}
                className="border rounded-lg p-2.5 md:col-span-2"
                required
              />
              <input
                type="number"
                step="0.01"
                placeholder="Subtotal USD *"
                value={nuevaFactura.subtotal_usd}
                onChange={(e) => setNuevaFactura({ ...nuevaFactura, subtotal_usd: e.target.value })}
                className="border rounded-lg p-2.5"
                required
              />
              <button type="submit" className="bg-slate-900 text-white font-semibold rounded-lg px-4 py-2.5">
                Emitir Factura
              </button>
            </form>

            <div className="text-xs text-slate-600">
              Total factura nueva: <strong className="text-emerald-700">{fmtBs(totalNuevaFacturaUsd, tasaInfo.tasa_bs)}</strong>
            </div>

            <div className="divide-y border rounded-lg text-sm">
              {facturas.map((f) => (
                <div key={f.id} className="p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold mr-2">{f.numero_factura}</span>
                    <strong>{f.cliente_nombre || 'Cliente General'}</strong> — {f.concepto}
                    <div className="text-xs text-emerald-700 font-semibold">{fmtBs(f.total_usd, f.tasa_aplicada_bs)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-slate-100 font-semibold">{f.estado}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleImprimirRegistro({
                          codigo: f.numero_factura,
                          tipo: 'FACTURA',
                          subtipo: f.estado,
                          cliente: f.cliente_nombre || 'Cliente General',
                          detalle: f.concepto,
                          estado: f.estado,
                          total_usd: f.total_usd,
                          tasa_bs: f.tasa_aplicada_bs
                        })
                      }
                      className="bg-slate-800 text-white text-xs px-2.5 py-1.5 rounded inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> 58mm
                    </button>
                  </div>
                </div>
              ))}
              {facturas.length === 0 && <div className="p-4 text-slate-400 text-center">No hay facturas emitidas.</div>}
            </div>
          </section>
        )}

        {tab === 'finanzas' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-lg font-bold">Pagos, Abonos, Gastos y Servicios</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-xs text-emerald-800 font-semibold">Pagos y Abonos Registrados</div>
                <div className="text-lg font-bold text-emerald-900">{fmtBs(totalPagosUsd, tasaInfo.tasa_bs)}</div>
              </div>
              <div className="p-4 rounded-lg bg-rose-50 border border-rose-200">
                <div className="text-xs text-rose-800 font-semibold">Gastos Operativos</div>
                <div className="text-lg font-bold text-rose-900">{fmtBs(totalGastosUsd, tasaInfo.tasa_bs)}</div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-600 font-semibold">Servicios y Comisiones</div>
                <div className="text-lg font-bold text-slate-900">{servicios.length} servicios</div>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevoPago.monto_usd) return;
                await window.api.registrarPagoAbono({ ...nuevoPago, tasa_aplicada_bs: Number(tasaInfo.tasa_bs) });
                setNuevoPago({ referencia_codigo: '', cliente_id: '', monto_usd: '', metodo_pago: 'Pago Móvil', tipo_registro: 'ABONO', nota: '' });
                await cargarTodo();
                notificar('Pago/abono registrado.');
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-sm border-t pt-4"
            >
              <input
                type="text"
                placeholder="Código / Orden"
                value={nuevoPago.referencia_codigo}
                onChange={(e) => setNuevoPago({ ...nuevoPago, referencia_codigo: e.target.value })}
                className="border rounded-lg p-2"
              />
              <select
                value={nuevoPago.cliente_id}
                onChange={(e) => setNuevoPago({ ...nuevoPago, cliente_id: e.target.value })}
                className="border rounded-lg p-2 bg-white"
              >
                <option value="">Cliente...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Monto USD *"
                value={nuevoPago.monto_usd}
                onChange={(e) => setNuevoPago({ ...nuevoPago, monto_usd: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <input
                type="text"
                placeholder="Método"
                value={nuevoPago.metodo_pago}
                onChange={(e) => setNuevoPago({ ...nuevoPago, metodo_pago: e.target.value })}
                className="border rounded-lg p-2"
              />
              <button type="submit" className="bg-emerald-700 text-white font-semibold rounded-lg px-3 py-2">
                Registrar Pago / Abono
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevoGasto.concepto.trim() || !nuevoGasto.monto_usd) return;
                await window.api.crearGasto({ ...nuevoGasto, tasa_aplicada_bs: Number(tasaInfo.tasa_bs) });
                setNuevoGasto({ concepto: '', categoria: 'Operativo', monto_usd: '' });
                await cargarTodo();
                notificar('Gasto registrado.');
              }}
              className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-sm border-t pt-4"
            >
              <input
                type="text"
                placeholder="Concepto del gasto *"
                value={nuevoGasto.concepto}
                onChange={(e) => setNuevoGasto({ ...nuevoGasto, concepto: e.target.value })}
                className="border rounded-lg p-2 md:col-span-2"
                required
              />
              <input
                type="number"
                step="0.01"
                placeholder="Monto USD *"
                value={nuevoGasto.monto_usd}
                onChange={(e) => setNuevoGasto({ ...nuevoGasto, monto_usd: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <button type="submit" className="bg-rose-700 text-white font-semibold rounded-lg px-3 py-2">
                Registrar Gasto
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!nuevoServicio.codigo.trim() || !nuevoServicio.nombre.trim()) return;
                await window.api.crearServicio(nuevoServicio);
                setNuevoServicio({ codigo: '', nombre: '', categoria: 'Electrodomésticos', precio_base_usd: '', comision_pct: '' });
                await cargarTodo();
                notificar('Servicio agregado.');
              }}
              className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-sm border-t pt-4"
            >
              <input
                type="text"
                placeholder="Código servicio *"
                value={nuevoServicio.codigo}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, codigo: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <input
                type="text"
                placeholder="Servicio *"
                value={nuevoServicio.nombre}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, nombre: e.target.value })}
                className="border rounded-lg p-2"
                required
              />
              <input
                type="number"
                step="0.01"
                placeholder="Precio base USD"
                value={nuevoServicio.precio_base_usd}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, precio_base_usd: e.target.value })}
                className="border rounded-lg p-2"
              />
              <input
                type="number"
                step="0.1"
                placeholder="Comisión %"
                value={nuevoServicio.comision_pct}
                onChange={(e) => setNuevoServicio({ ...nuevoServicio, comision_pct: e.target.value })}
                className="border rounded-lg p-2"
              />
              <button type="submit" className="bg-slate-900 text-white font-semibold rounded-lg px-3 py-2">
                Agregar Servicio
              </button>
            </form>
          </section>
        )}

        {tab === 'compras_inv' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
            <h2 className="text-lg font-bold">Repuestos, Proveedores y Órdenes de Compra</h2>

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
                placeholder="Repuesto"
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
              <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg px-3 py-2">
                Guardar Repuesto
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b text-xs uppercase text-slate-600">
                    <th className="py-2 px-3">Código</th>
                    <th className="py-2 px-3">Repuesto</th>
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

            <div className="border-t pt-4 space-y-4">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Truck className="w-4 h-4" /> Proveedores y Órdenes de Compra ({compras.length})
              </h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!nuevoProveedor.nombre.trim()) return;
                  await window.api.crearProveedor(nuevoProveedor);
                  setNuevoProveedor({ nombre: '', telefono: '', rif: '', contacto: '', notas: '' });
                  await cargarTodo();
                  notificar('Proveedor guardado.');
                }}
                className="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-sm"
              >
                <input
                  type="text"
                  placeholder="Nombre proveedor *"
                  value={nuevoProveedor.nombre}
                  onChange={(e) => setNuevoProveedor({ ...nuevoProveedor, nombre: e.target.value })}
                  className="border rounded-lg p-2"
                  required
                />
                <input
                  type="text"
                  placeholder="Teléfono"
                  value={nuevoProveedor.telefono}
                  onChange={(e) => setNuevoProveedor({ ...nuevoProveedor, telefono: e.target.value })}
                  className="border rounded-lg p-2"
                />
                <input
                  type="text"
                  placeholder="RIF"
                  value={nuevoProveedor.rif}
                  onChange={(e) => setNuevoProveedor({ ...nuevoProveedor, rif: e.target.value })}
                  className="border rounded-lg p-2"
                />
                <button type="submit" className="bg-slate-800 text-white font-semibold rounded-lg px-3 py-2">
                  Guardar Proveedor
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!nuevaCompra.proveedor_id || !nuevaCompra.repuesto_id) return;
                  await window.api.crearCompra({ ...nuevaCompra, tasa_aplicada_bs: Number(tasaInfo.tasa_bs) });
                  setNuevaCompra({ proveedor_id: '', repuesto_id: '', cantidad: '1', costo_unitario_usd: '' });
                  await cargarTodo();
                  notificar('Compra registrada y stock sumado al inventario.');
                }}
                className="grid grid-cols-1 md:grid-cols-5 gap-2.5 text-sm"
              >
                <select
                  value={nuevaCompra.proveedor_id}
                  onChange={(e) => setNuevaCompra({ ...nuevaCompra, proveedor_id: e.target.value })}
                  className="border rounded-lg p-2 bg-white"
                  required
                >
                  <option value="">Proveedor *</option>
                  {proveedores.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
                <select
                  value={nuevaCompra.repuesto_id}
                  onChange={(e) => setNuevaCompra({ ...nuevaCompra, repuesto_id: e.target.value })}
                  className="border rounded-lg p-2 bg-white"
                  required
                >
                  <option value="">Repuesto *</option>
                  {inventario.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Cantidad"
                  value={nuevaCompra.cantidad}
                  onChange={(e) => setNuevaCompra({ ...nuevaCompra, cantidad: e.target.value })}
                  className="border rounded-lg p-2"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Costo unit. USD"
                  value={nuevaCompra.costo_unitario_usd}
                  onChange={(e) => setNuevaCompra({ ...nuevaCompra, costo_unitario_usd: e.target.value })}
                  className="border rounded-lg p-2"
                  required
                />
                <button type="submit" className="bg-emerald-700 text-white font-semibold rounded-lg px-3 py-2">
                  Registrar Compra
                </button>
              </form>
            </div>
          </section>
        )}

        {tab === 'clientes' && (
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-5">
            <h2 className="text-lg font-bold">Clientes e Historial</h2>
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
                  <li key={c.id} className="p-3 flex items-center justify-between gap-2">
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
              Panel de Administrador, TallERP ID y Ticket 58mm
            </h2>

            {!adminDesbloqueado ? (
              <form onSubmit={handleDesbloquearAdmin} className="max-w-sm space-y-3">
                <label className="block text-xs font-semibold">Clave de Administrador</label>
                <input
                  ref={adminInputRef}
                  type="password"
                  autoFocus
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
                  <label className="block text-xs font-semibold mb-1">TallERP ID</label>
                  <input
                    type="text"
                    value={adminConfig.taller_erp_id || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, taller_erp_id: e.target.value })}
                    className="border rounded-lg p-2 w-full font-mono"
                  />
                </div>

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

                <div>
                  <label className="block text-xs font-semibold mb-1">Pie de Página / Garantía</label>
                  <input
                    type="text"
                    value={adminConfig.ticket_pie || ''}
                    onChange={(e) => setAdminConfig({ ...adminConfig, ticket_pie: e.target.value })}
                    className="border rounded-lg p-2 w-full"
                  />
                </div>

                <div className="md:col-span-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleGuardarAdmin}
                    className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-4 py-2 rounded-lg"
                  >
                    Guardar Configuración
                  </button>
                </div>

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
                        await cargarTodo();
                        notificar(`PDF generado en: ${res.ruta}`);
                      } else if (res.error !== 'Guardado cancelado') {
                        notificar(res.error);
                      }
                    }}
                    className="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 rounded text-sm font-semibold"
                  >
                    Generar PDF del Mes
                  </button>
                </div>

                <div className="md:col-span-2 border-t pt-4 flex flex-wrap items-center gap-3">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <HardDriveDownload className="w-4 h-4" />
                    Respaldo de Base de Datos:
                  </span>
                  <input
                    type="text"
                    placeholder="Ruta de carpeta en USB (ej. E:\Respaldos_DB)"
                    value={rutaRespaldoUsb}
                    onChange={(e) => setRutaRespaldoUsb(e.target.value)}
                    className="border p-2 rounded text-sm flex-1 min-w-[220px]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!rutaRespaldoUsb.trim()) return notificar('Indique la carpeta destino.');
                      const res = await window.api.respaldarDb(rutaRespaldoUsb.trim());
                      if (res.ok) notificar(`Respaldo creado en: ${res.destino}`);
                    }}
                    className="bg-sky-700 hover:bg-sky-600 text-white px-4 py-2 rounded text-sm font-semibold"
                  >
                    Respaldar Ahora
                  </button>
                </div>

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
