import React, { useEffect, useState } from 'react';

declare global {
  interface Window {
    api: any;
  }
}

export default function App() {
  const [tab, setTab] = useState<'registro' | 'nueva_orden' | 'venta_directa' | 'inventario' | 'clientes' | 'admin'>('registro');
  const [tasa, setTasa] = useState<number>(50);
  const [fuenteTasa, setFuenteTasa] = useState<string>('INICIAL');
  const [tasaManualInput, setTasaManualInput] = useState<string>('');

  const [config, setConfig] = useState<any>({});
  const [ui, setUi] = useState<any>({});
  const [auditoria, setAuditoria] = useState<any[]>([]);
  const [impresoras, setImpresoras] = useState<any[]>([]);

  const [clientes, setClientes] = useState<any[]>([]);
  const [inventario, setInventario] = useState<any[]>([]);
  const [registros, setRegistros] = useState<any[]>([]);
  const [busqueda, setBusqueda] = useState<string>('');

  const [clienteId, setClienteId] = useState<string>('');
  const [modalidad, setModalidad] = useState<'LOCAL' | 'DOMICILIO'>('LOCAL');
  const [equipoDesc, setEquipoDesc] = useState('');
  const [serialImei, setSerialImei] = useState('');
  const [falla, setFalla] = useState('');
  const [tecnico, setTecnico] = useState('');
  const [direccionVisita, setDireccionVisita] = useState('');
  const [referenciaVisita, setReferenciaVisita] = useState('');
  const [costoTraslado, setCostoTraslado] = useState('');
  const [manoObra, setManoObra] = useState('');
  const [abono, setAbono] = useState('');
  const [repuestosOrden, setRepuestosOrden] = useState<any[]>([]);

  const [carritoVenta, setCarritoVenta] = useState<any[]>([]);
  const [clienteVentaId, setClienteVentaId] = useState<string>('');
  const [metodoPago, setMetodoPago] = useState('Pago Móvil / Efectivo');

  const [nuevoRep, setNuevoRep] = useState({ codigo: '', nombre: '', categoria: 'Repuesto', precio_usd: '', stock_disponible: '', stock_minimo: '1' });

  const [nuevoCli, setNuevoCli] = useState({ nombre: '', telefono: '', cedula_rif: '', direccion: '', notas: '' });
  const [historialSel, setHistorialSel] = useState<any>(null);

  const [adminDesbloqueado, setAdminDesbloqueado] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [mesReporte, setMesReporte] = useState(new Date().toISOString().slice(0, 7));

  const cargarTodo = async () => {
    const t = await window.api.obtenerTasa();
    if (t) {
      setTasa(t.tasa_bs);
      setFuenteTasa(t.fuente);
    }
    const adm = await window.api.obtenerAdmin();
    setConfig(adm.config || {});
    setUi(adm.ui || {});
    setAuditoria(adm.auditoria || []);

    setClientes(await window.api.listarClientes());
    setInventario(await window.api.listarInventario());
    setRegistros(await window.api.buscarRegistro(busqueda));
    setImpresoras(await window.api.listarImpresoras());
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  useEffect(() => {
    window.api?.buscarRegistro(busqueda).then(setRegistros);
  }, [busqueda]);

  const fmtBs = (usd: number, tasaRef = tasa) =>
    `Bs. ${(Number(usd || 0) * Number(tasaRef || 0)).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const generarHtml58mm = (datos: {
    codigo: string;
    tipoTexto: string;
    cliente: string;
    detalle: string;
    items: { nombre: string; cantidad: number; subtotalUsd: number }[];
    manoObraUsd?: number;
    trasladoUsd?: number;
    abonoUsd?: number;
    totalUsd: number;
    tasaUsada: number;
  }) => {
    const filasItems = datos.items
      .map(
        (i) => `
        <tr>
          <td>${i.cantidad}x ${i.nombre}</td>
          <td style="text-align:right">${fmtBs(i.subtotalUsd, datos.tasaUsada)}</td>
        </tr>`
      )
      .join('');

    return `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        @page { size: 58mm auto; margin: 0; }
        body {
          width: 54mm;
          margin: 0 auto;
          padding: 2mm 1mm;
          font-family: 'Courier New', monospace;
          font-size: 11px;
          color: #000;
          line-height: 1.25;
        }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .line { border-top: 1px dashed #000; margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
        td { vertical-align: top; padding: 1px 0; }
      </style>
    </head>
    <body>
      <div class="center bold">${config.ticket_titulo || 'SERVICIO TÉCNICO'}</div>
      <div class="center" style="font-size:9.5px">${config.ticket_subtitulo || 'COMPROBANTE NO FISCAL'}</div>
      <div class="center" style="font-size:9.5px">${config.ticket_rif_tel || ''}</div>
      <div class="line"></div>
      <div><span class="bold">Doc:</span> ${datos.codigo} (${datos.tipoTexto})</div>
      <div><span class="bold">Fecha:</span> ${new Date().toLocaleString('es-VE')}</div>
      <div><span class="bold">Cliente:</span> ${datos.cliente}</div>
      <div><span class="bold">Detalle:</span> ${datos.detalle}</div>
      <div class="line"></div>
      <table>
        ${filasItems}
        ${datos.manoObraUsd ? `<tr><td>Mano de obra</td><td style="text-align:right">${fmtBs(datos.manoObraUsd, datos.tasaUsada)}</td></tr>` : ''}
        ${datos.trasladoUsd ? `<tr><td>Servicio domicilio</td><td style="text-align:right">${fmtBs(datos.trasladoUsd, datos.tasaUsada)}</td></tr>` : ''}
      </table>
      <div class="line"></div>
      <table>
        <tr class="bold">
          <td>TOTAL A PAGAR:</td>
          <td style="text-align:right">${fmtBs(datos.totalUsd, datos.tasaUsada)}</td>
        </tr>
        ${
          datos.abonoUsd
            ? `<tr><td>Abonado:</td><td style="text-align:right">${fmtBs(datos.abonoUsd, datos.tasaUsada)}</td></tr>
               <tr class="bold"><td>Restante:</td><td style="text-align:right">${fmtBs(datos.totalUsd - datos.abonoUsd, datos.tasaUsada)}</td></tr>`
            : ''
        }
      </table>
      ${config.ticket_mostrar_tasa === '1' ? `<div style="font-size:9px;margin-top:3px;">Ref. tasa: Bs. ${datos.tasaUsada}</div>` : ''}
      <div class="line"></div>
      <div class="center" style="font-size:9.5px">${config.ticket_pie || ''}</div>
      <br/><br/>
    </body>
    </html>`;
  };

  const imprimirRegistro = async (reg: any) => {
    if (reg.tipo === 'ORDEN') {
      const det = await window.api.detalleOrden(reg.id);
      const html = generarHtml58mm({
        codigo: det.orden.codigo_orden,
        tipoTexto: det.orden.modalidad,
        cliente: det.orden.cliente_nombre,
        detalle: det.orden.equipo_descripcion,
        items: det.items.map((it: any) => ({
          nombre: it.repuesto_nombre,
          cantidad: it.cantidad,
          subtotalUsd: it.cantidad * it.precio_unitario_usd
        })),
        manoObraUsd: det.orden.mano_obra_usd,
        trasladoUsd: det.orden.costo_traslado_usd,
        abonoUsd: det.orden.abono_usd,
        totalUsd: det.orden.total_usd,
        tasaUsada: det.orden.tasa_aplicada_bs
      });
      await window.api.imprimir58mm({ htmlTicket: html, deviceName: config.impresora_nombre });
    } else {
      const html = generarHtml58mm({
        codigo: reg.codigo,
        tipoTexto: 'VENTA',
        cliente: reg.cliente,
        detalle: reg.detalle,
        items: [{ nombre: 'Repuestos / Accesorios mostrador', cantidad: 1, subtotalUsd: reg.total_usd }],
        totalUsd: reg.total_usd,
        tasaUsada: reg.tasa_bs
      });
      await window.api.imprimir58mm({ htmlTicket: html, deviceName: config.impresora_nombre });
    }
  };

  const guardarNuevaOrden = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteId) return alert('Selecciona un cliente');
    await window.api.crearOrden({
      cliente_id: Number(clienteId),
      equipo_descripcion: equipoDesc,
      serial_imei: serialImei,
      falla_reportada: falla,
      tecnico_asignado: tecnico,
      modalidad,
      direccion_visita: direccionVisita,
      referencia_visita: referenciaVisita,
      costo_traslado_usd: modalidad === 'DOMICILIO' ? Number(costoTraslado || 0) : 0,
      mano_obra_usd: Number(manoObra || 0),
      abono_usd: Number(abono || 0),
      tasa_aplicada_bs: tasa,
      repuestos: repuestosOrden
    });
    setEquipoDesc('');
    setSerialImei('');
    setFalla('');
    setCostoTraslado('');
    setManoObra('');
    setAbono('');
    setRepuestosOrden([]);
    await cargarTodo();
    setTab('registro');
  };

  const validarOrden = async (id: number) => {
    const res = await window.api.validarReparacion(id);
    if (!res.ok) alert(res.error);
    else alert('Reparación validada. Los repuestos reservados se han descontado del inventario.');
    cargarTodo();
  };

  const procesarVentaDirecta = async () => {
    if (carritoVenta.length === 0) return alert('Agrega al menos un repuesto');
    await window.api.crearVentaDirecta({
      cliente_id: clienteVentaId ? Number(clienteVentaId) : null,
      tasa_aplicada_bs: tasa,
      metodo_pago: metodoPago,
      items: carritoVenta
    });
    setCarritoVenta([]);
    await cargarTodo();
    setTab('registro');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bold text-lg">{config.ticket_titulo || 'Servicio Técnico POS'}</h1>
          <span className="text-xs text-slate-300">Impresora 58mm (Solo Bs.) • Base USD</span>
        </div>

        <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-lg">
          <span className="text-sm font-semibold text-emerald-400">
            Tasa: Bs. {tasa.toFixed(2)} ({fuenteTasa})
          </span>
          <button
            onClick={async () => {
              const r = await window.api.sincronizarTasaOficial();
              if (!r.ok) alert(r.error);
              cargarTodo();
            }}
            className="bg-emerald-600 hover:bg-emerald-500 text-xs px-2 py-1 rounded"
          >
            Sincronizar BCV
          </button>
          <input
            type="number"
            step="0.01"
            placeholder="Manual"
            value={tasaManualInput}
            onChange={(e) => setTasaManualInput(e.target.value)}
            className="w-20 text-black text-xs px-2 py-1 rounded"
          />
          <button
            onClick={async () => {
              if (!tasaManualInput) return;
              await window.api.actualizarTasaManual({ tasa_bs: Number(tasaManualInput), fuente: 'MANUAL' });
              setTasaManualInput('');
              cargarTodo();
            }}
            className="bg-blue-600 hover:bg-blue-500 text-xs px-2 py-1 rounded"
          >
            Fijar
          </button>
        </div>
      </header>

      <nav className="bg-white border-b px-4 py-2 flex flex-wrap gap-2">
        {[
          ['registro', '1. Registro y Buscador'],
          ['nueva_orden', '2. Nueva Reparación (Local/Domicilio)'],
          ['venta_directa', '3. Venta Directa Repuestos'],
          ['inventario', '4. Inventario'],
          ['clientes', '5. Clientes Frecuentes'],
          ['admin', '6. Admin & Ticket 58mm']
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key as any)}
            className={`px-3 py-1.5 rounded text-sm font-medium ${
              tab === key ? 'bg-blue-600 text-white' : 'bg-slate-100 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="p-4 flex-1 max-w-7xl w-full mx-auto">
        {tab === 'registro' && (
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex flex-wrap gap-3 justify-between items-center mb-4">
              <h2 className="font-bold text-lg">Registro de Servicios, Reparaciones y Ventas</h2>
              <input
                type="text"
                placeholder="Buscar por código, cliente, teléfono, equipo, serial o estado..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="border rounded px-3 py-2 w-full md:w-96 text-sm"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-left border-b">
                    <th className="p-2">Código</th>
                    <th className="p-2">Tipo / Modalidad</th>
                    <th className="p-2">Cliente</th>
                    <th className="p-2">Detalle</th>
                    <th className="p-2">Total USD</th>
                    <th className="p-2">Equiv. Bs.</th>
                    <th className="p-2">Estado</th>
                    <th className="p-2">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {registros.map((r) => (
                    <tr key={`${r.tipo}-${r.id}`} className="border-b hover:bg-slate-50">
                      <td className="p-2 font-mono font-bold">{r.codigo}</td>
                      <td className="p-2">
                        <span className="px-2 py-0.5 rounded text-xs bg-slate-200">{r.tipo} • {r.subtipo}</span>
                      </td>
                      <td className="p-2">{r.cliente} <div className="text-xs text-slate-500">{r.telefono}</div></td>
                      <td className="p-2">{r.detalle}</td>
                      <td className="p-2 font-semibold">${Number(r.total_usd).toFixed(2)}</td>
                      <td className="p-2 font-semibold text-emerald-700">{fmtBs(r.total_usd, r.tasa_bs)}</td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${r.validada ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {r.estado}
                        </span>
                      </td>
                      <td className="p-2 flex flex-wrap gap-1">
                        {r.tipo === 'ORDEN' && !r.validada && (
                          <button
                            onClick={() => validarOrden(r.id)}
                            className="bg-emerald-600 text-white px-2 py-1 rounded text-xs"
                          >
                            Validar Reparación
                          </button>
                        )}
                        <button
                          onClick={() => imprimirRegistro(r)}
                          className="bg-slate-800 text-white px-2 py-1 rounded text-xs"
                        >
                          Imprimir 58mm (Bs.)
                        </button>
                        {adminDesbloqueado && (
                          <button
                            onClick={async () => {
                              if (confirm(`¿Eliminar ${r.codigo}? Se revertirá el inventario.`)) {
                                await window.api.eliminarRegistroAdmin({ tipo: r.tipo, id: r.id, codigo: r.codigo });
                                cargarTodo();
                              }
                            }}
                            className="bg-red-600 text-white px-2 py-1 rounded text-xs"
                          >
                            Eliminar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'nueva_orden' && (
          <form onSubmit={guardarNuevaOrden} className="bg-white p-4 rounded-lg shadow grid grid-cols-1 md:grid-cols-2 gap-4">
            <h2 className="md:col-span-2 font-bold text-lg">Registrar Orden de Reparación</h2>

            <div>
              <label className="block text-xs font-semibold mb-1">Cliente</label>
              <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="border rounded p-2 w-full" required>
                <option value="">-- Seleccionar Cliente --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre} ({c.telefono})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Modalidad de Servicio</label>
              <select value={modalidad} onChange={(e) => setModalidad(e.target.value as any)} className="border rounded p-2 w-full">
                <option value="LOCAL">En el Local</option>
                <option value="DOMICILIO">A Domicilio</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{ui.campo_equipo || 'Equipo / Modelo'}</label>
              <input value={equipoDesc} onChange={(e) => setEquipoDesc(e.target.value)} className="border rounded p-2 w-full" required />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{ui.campo_serial || 'Serial / IMEI'}</label>
              <input value={serialImei} onChange={(e) => setSerialImei(e.target.value)} className="border rounded p-2 w-full" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">{ui.campo_tecnico || 'Técnico Asignado'}</label>
              <input value={tecnico} onChange={(e) => setTecnico(e.target.value)} className="border rounded p-2 w-full" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Falla Reportada</label>
              <input value={falla} onChange={(e) => setFalla(e.target.value)} className="border rounded p-2 w-full" />
            </div>

            {modalidad === 'DOMICILIO' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">Dirección de Visita a Domicilio</label>
                  <input value={direccionVisita} onChange={(e) => setDireccionVisita(e.target.value)} className="border rounded p-2 w-full" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Costo Traslado (USD)</label>
                  <input type="number" step="0.01" placeholder="Ej. 5.00" value={costoTraslado} onChange={(e) => setCostoTraslado(e.target.value)} className="border rounded p-2 w-full" />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Mano de Obra (USD — Campo libre)</label>
              <input type="number" step="0.01" min="0" placeholder="Escriba el monto de mano de obra (ej. 15.00)" value={manoObra} onChange={(e) => setManoObra(e.target.value)} className="border rounded p-2 w-full" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Abono / Adelanto (USD)</label>
              <input type="number" step="0.01" min="0" placeholder="Ej. 10.00" value={abono} onChange={(e) => setAbono(e.target.value)} className="border rounded p-2 w-full" />
            </div>

            <div className="md:col-span-2 border-t pt-3">
              <label className="block text-xs font-semibold mb-2">Asignar Repuestos (Se reservan y se descuentan SOLO al validar)</label>
              <div className="flex gap-2 mb-2">
                <select
                  onChange={(e) => {
                    const rep = inventario.find((i) => i.id === Number(e.target.value));
                    if (rep) {
                      setRepuestosOrden([...repuestosOrden, { repuesto_id: rep.id, nombre: rep.nombre, cantidad: 1, precio_unitario_usd: rep.precio_usd }]);
                    }
                    e.target.value = '';
                  }}
                  className="border rounded p-2 flex-1"
                >
                  <option value="">+ Agregar repuesto del inventario...</option>
                  {inventario.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.codigo} - {i.nombre} (${i.precio_usd} | Disp: {i.stock_disponible - i.stock_reservado})
                    </option>
                  ))}
                </select>
              </div>
              {repuestosOrden.map((r, idx) => (
                <div key={idx} className="text-sm flex justify-between bg-slate-50 p-2 rounded mb-1">
                  <span>{r.cantidad}x {r.nombre} (${r.precio_unitario_usd} c/u)</span>
                  <button type="button" onClick={() => setRepuestosOrden(repuestosOrden.filter((_, i) => i !== idx))} className="text-red-600 text-xs">Quitar</button>
                </div>
              ))}
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button type="submit" className="bg-blue-600 text-white px-5 py-2 rounded font-semibold">Guardar Orden</button>
            </div>
          </form>
        )}

        {tab === 'venta_directa' && (
          <div className="bg-white p-4 rounded-lg shadow space-y-4">
            <h2 className="font-bold text-lg">Venta Directa de Repuestos en el Local</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={clienteVentaId} onChange={(e) => setClienteVentaId(e.target.value)} className="border rounded p-2">
                <option value="">Cliente Mostrador (Opcional)</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
              <input value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} placeholder="Método de pago" className="border rounded p-2" />
              <select
                onChange={(e) => {
                  const rep = inventario.find((i) => i.id === Number(e.target.value));
                  if (rep && rep.stock_disponible > 0) {
                    setCarritoVenta([...carritoVenta, { repuesto_id: rep.id, nombre: rep.nombre, cantidad: 1, precio_unitario_usd: rep.precio_usd }]);
                  }
                  e.target.value = '';
                }}
                className="border rounded p-2"
              >
                <option value="">+ Agregar producto / repuesto...</option>
                {inventario.map((i) => (
                  <option key={i.id} value={i.id}>{i.nombre} - ${i.precio_usd} ({fmtBs(i.precio_usd)}) [Stock: {i.stock_disponible}]</option>
                ))}
              </select>
            </div>

            {carritoVenta.map((it, idx) => (
              <div key={idx} className="flex justify-between items-center border-b py-2 text-sm">
                <span>{it.cantidad}x {it.nombre}</span>
                <span>${it.precio_unitario_usd} / {fmtBs(it.precio_unitario_usd)}</span>
                <button onClick={() => setCarritoVenta(carritoVenta.filter((_, i) => i !== idx))} className="text-red-600 text-xs">Quitar</button>
              </div>
            ))}

            <button onClick={procesarVentaDirecta} className="bg-emerald-600 text-white px-4 py-2 rounded font-semibold">
              Cobrar y Descontar Stock
            </button>
          </div>
        )}

        {tab === 'inventario' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await window.api.guardarInventario({
                  ...nuevoRep,
                  precio_usd: Number(nuevoRep.precio_usd),
                  stock_disponible: Number(nuevoRep.stock_disponible),
                  stock_minimo: Number(nuevoRep.stock_minimo)
                });
                setNuevoRep({ codigo: '', nombre: '', categoria: 'Repuesto', precio_usd: '', stock_disponible: '', stock_minimo: '1' });
                cargarTodo();
              }}
              className="bg-white p-4 rounded-lg shadow grid grid-cols-2 md:grid-cols-6 gap-2"
            >
              <input placeholder="Código" value={nuevoRep.codigo} onChange={(e) => setNuevoRep({ ...nuevoRep, codigo: e.target.value })} className="border p-2 rounded text-sm" required />
              <input placeholder="Nombre repuesto/producto" value={nuevoRep.nombre} onChange={(e) => setNuevoRep({ ...nuevoRep, nombre: e.target.value })} className="border p-2 rounded text-sm md:col-span-2" required />
              <input type="number" step="0.01" placeholder="Precio USD" value={nuevoRep.precio_usd} onChange={(e) => setNuevoRep({ ...nuevoRep, precio_usd: e.target.value })} className="border p-2 rounded text-sm" required />
              <input type="number" placeholder="Cantidad" value={nuevoRep.stock_disponible} onChange={(e) => setNuevoRep({ ...nuevoRep, stock_disponible: e.target.value })} className="border p-2 rounded text-sm" required />
              <button type="submit" className="bg-blue-600 text-white rounded text-sm font-semibold">Agregar</button>
            </form>

            <div className="bg-white p-4 rounded-lg shadow overflow-x-auto">
              <h2 className="font-bold mb-2">Inventario Actual</h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-100 text-left border-b">
                    <th className="p-2">Código</th>
                    <th className="p-2">Producto / Repuesto</th>
                    <th className="p-2">Precio USD</th>
                    <th className="p-2">Precio Bs.</th>
                    <th className="p-2">Disponible</th>
                    <th className="p-2">Reservado (Sin validar)</th>
                  </tr>
                </thead>
                <tbody>
                  {inventario.map((i) => (
                    <tr key={i.id} className="border-b">
                      <td className="p-2 font-mono">{i.codigo}</td>
                      <td className="p-2">{i.nombre}</td>
                      <td className="p-2">${Number(i.precio_usd).toFixed(2)}</td>
                      <td className="p-2 text-emerald-700 font-semibold">{fmtBs(i.precio_usd)}</td>
                      <td className="p-2 font-bold">{i.stock_disponible}</td>
                      <td className="p-2 text-amber-700">{i.stock_reservado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'clientes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg shadow space-y-3">
              <h2 className="font-bold">Registrar Cliente Frecuente</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await window.api.crearCliente(nuevoCli);
                  setNuevoCli({ nombre: '', telefono: '', cedula_rif: '', direccion: '', notas: '' });
                  cargarTodo();
                }}
                className="space-y-2"
              >
                <input placeholder="Nombre completo" value={nuevoCli.nombre} onChange={(e) => setNuevoCli({ ...nuevoCli, nombre: e.target.value })} className="border p-2 rounded w-full text-sm" required />
                <input placeholder="Teléfono / WhatsApp" value={nuevoCli.telefono} onChange={(e) => setNuevoCli({ ...nuevoCli, telefono: e.target.value })} className="border p-2 rounded w-full text-sm" />
                <input placeholder="Cédula / RIF" value={nuevoCli.cedula_rif} onChange={(e) => setNuevoCli({ ...nuevoCli, cedula_rif: e.target.value })} className="border p-2 rounded w-full text-sm" />
                <input placeholder="Dirección habitual (Domicilio)" value={nuevoCli.direccion} onChange={(e) => setNuevoCli({ ...nuevoCli, direccion: e.target.value })} className="border p-2 rounded w-full text-sm" />
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold">Guardar Cliente</button>
              </form>

              <div className="border-t pt-3 space-y-1">
                {clientes.map((c) => (
                  <div key={c.id} className="flex justify-between items-center p-2 border rounded text-sm">
                    <div>
                      <div className="font-bold">{c.nombre}</div>
                      <div className="text-xs text-slate-500">{c.telefono} • {c.direccion}</div>
                    </div>
                    <button
                      onClick={async () => setHistorialSel({ cliente: c, data: await window.api.historialCliente(c.id) })}
                      className="bg-slate-800 text-white px-2 py-1 rounded text-xs"
                    >
                      Ver Historial
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow">
              <h2 className="font-bold mb-2">Historial del Cliente</h2>
              {historialSel ? (
                <div className="space-y-3 text-sm">
                  <div className="p-2 bg-slate-100 rounded">
                    <strong>{historialSel.cliente.nombre}</strong> — {historialSel.cliente.cedula_rif}
                  </div>
                  <div>
                    <h3 className="font-semibold">Reparaciones ({historialSel.data.ordenes.length})</h3>
                    {historialSel.data.ordenes.map((o: any) => (
                      <div key={o.id} className="border-b py-1">{o.codigo_orden} • {o.equipo_descripcion} • ${o.total_usd} ({o.estado})</div>
                    ))}
                  </div>
                  <div>
                    <h3 className="font-semibold">Compras Directas ({historialSel.data.ventas.length})</h3>
                    {historialSel.data.ventas.map((v: any) => (
                      <div key={v.id} className="border-b py-1">{v.codigo_venta} • ${v.total_usd} • {v.fecha_venta}</div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Selecciona un cliente para ver sus reparaciones y compras.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'admin' && (
          <div className="bg-white p-4 rounded-lg shadow space-y-4">
            {!adminDesbloqueado ? (
              <div className="max-w-xs space-y-2">
                <h2 className="font-bold">Acceso Administrador (PIN por defecto: 1234)</h2>
                <input type="password" value={pinInput} onChange={(e) => setPinInput(e.target.value)} placeholder="PIN Admin" className="border p-2 rounded w-full" />
                <button
                  onClick={() => {
                    if (pinInput === (config.admin_pin || '1234')) setAdminDesbloqueado(true);
                    else alert('PIN incorrecto');
                  }}
                  className="bg-slate-900 text-white px-4 py-2 rounded text-sm"
                >
                  Desbloquear
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h3 className="font-bold">Diseñador de Comprobante No Fiscal (58mm - Solo Bs.)</h3>
                  <label className="block text-xs">Impresora Windows (FREMORT FRM-58D)</label>
                  <select
                    value={config.impresora_nombre || ''}
                    onChange={(e) => setConfig({ ...config, impresora_nombre: e.target.value })}
                    className="border p-2 rounded w-full text-sm"
                  >
                    <option value="">-- Diálogo de Windows --</option>
                    {impresoras.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                  </select>
                  <input value={config.ticket_titulo || ''} onChange={(e) => setConfig({ ...config, ticket_titulo: e.target.value })} placeholder="Título del local" className="border p-2 rounded w-full text-sm" />
                  <input value={config.ticket_subtitulo || ''} onChange={(e) => setConfig({ ...config, ticket_subtitulo: e.target.value })} placeholder="Subtítulo (No fiscal)" className="border p-2 rounded w-full text-sm" />
                  <input value={config.ticket_rif_tel || ''} onChange={(e) => setConfig({ ...config, ticket_rif_tel: e.target.value })} placeholder="RIF / Teléfono / Dirección" className="border p-2 rounded w-full text-sm" />
                  <textarea value={config.ticket_pie || ''} onChange={(e) => setConfig({ ...config, ticket_pie: e.target.value })} placeholder="Pie de página / Garantía" className="border p-2 rounded w-full text-sm" />
                </div>

                <div className="space-y-2">
                  <h3 className="font-bold">Renombrar Campos y Áreas</h3>
                  {Object.entries(ui).map(([k, v]) => (
                    <div key={k} className="flex gap-2 items-center">
                      <span className="text-xs w-36 text-slate-500">{k}</span>
                      <input value={String(v)} onChange={(e) => setUi({ ...ui, [k]: e.target.value })} className="border p-1.5 rounded flex-1 text-sm" />
                    </div>
                  ))}
                  <button
                    onClick={async () => {
                      await window.api.guardarAdmin({ config, ui });
                      alert('Configuración guardada');
                      cargarTodo();
                    }}
                    className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold mt-2"
                  >
                    Guardar Cambios de Administrador
                  </button>
                </div>

                <div className="md:col-span-2 border-t pt-4 flex flex-wrap items-center gap-3">
                  <span className="font-bold text-sm">Reporte Mensual en PDF (Solo Admin):</span>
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
                        cargarTodo();
                      } else if (res.error !== 'Guardado cancelado') {
                        alert(res.error);
                      }
                    }}
                    className="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 rounded text-sm font-semibold"
                  >
                    Generar PDF del Mes
                  </button>
                </div>

                <div className="md:col-span-2 border-t pt-3">
                  <h4 className="font-bold text-sm mb-2">Auditoría Reciente</h4>
                  <div className="space-y-1 text-xs max-h-40 overflow-y-auto">
                    {auditoria.map((a) => (
                      <div key={a.id} className="p-1.5 bg-slate-50 rounded border">
                        [{a.fecha_hora}] <strong>{a.accion}</strong> en <code>{a.tabla}</code> ({a.registro_id}) — {a.detalle}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
