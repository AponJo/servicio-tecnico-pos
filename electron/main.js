const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { initDatabase, getDb } = require('./database');

let mainWindow;
let dbFilePath;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    title: 'Sistema de Servicio Técnico & POS 58mm',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  dbFilePath = initDatabase();
  createWindow();
});

// --- TASA DE CAMBIO (BCV / OFICIAL + MANUAL) ---
ipcMain.handle('tasa:obtener', () => {
  return getDb().prepare('SELECT * FROM tasas_cambio ORDER BY id DESC LIMIT 1').get();
});

ipcMain.handle('tasa:actualizarManual', (_, { tasa_bs, fuente }) => {
  getDb().prepare('INSERT INTO tasas_cambio (tasa_bs, fuente) VALUES (?, ?)').run(Number(tasa_bs), fuente || 'MANUAL');
  return getDb().prepare('SELECT * FROM tasas_cambio ORDER BY id DESC LIMIT 1').get();
});

ipcMain.handle('tasa:sincronizarOficial', async () => {
  try {
    const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
    const data = await res.json();
    if (data && data.promedio) {
      const tasa = Number(data.promedio);
      getDb().prepare('INSERT INTO tasas_cambio (tasa_bs, fuente) VALUES (?, ?)').run(tasa, 'BCV / OFICIAL');
      return { ok: true, tasa };
    }
    return { ok: false, error: 'Respuesta sin tasa válida' };
  } catch (err) {
    return { ok: false, error: 'Sin conexión a internet. Puede ingresar la tasa manualmente.' };
  }
});

// --- CLIENTES FRECUENTES Y SU HISTORIAL ---
ipcMain.handle('clientes:listar', () => {
  return getDb().prepare('SELECT * FROM clientes ORDER BY nombre ASC').all();
});

ipcMain.handle('clientes:crear', (_, c) => {
  const info = getDb().prepare(
    'INSERT INTO clientes (nombre, telefono, cedula_rif, direccion, es_frecuente, notas) VALUES (?, ?, ?, ?, 1, ?)'
  ).run(c.nombre, c.telefono || '', c.cedula_rif || '', c.direccion || '', c.notas || '');
  return { id: info.lastInsertRowid };
});

ipcMain.handle('clientes:historial', (_, clienteId) => {
  const db = getDb();
  const ordenes = db.prepare('SELECT * FROM ordenes_servicio WHERE cliente_id = ? ORDER BY id DESC').all(clienteId);
  const ventas = db.prepare('SELECT * FROM ventas_directas WHERE cliente_id = ? ORDER BY id DESC').all(clienteId);
  return { ordenes, ventas };
});

// --- INVENTARIO Y REPUESTOS ---
ipcMain.handle('inventario:listar', () => {
  return getDb().prepare('SELECT * FROM repuestos ORDER BY nombre ASC').all();
});

ipcMain.handle('inventario:guardar', (_, item) => {
  const db = getDb();
  if (item.id) {
    db.prepare(
      'UPDATE repuestos SET codigo=?, nombre=?, categoria=?, precio_usd=?, stock_disponible=?, stock_minimo=? WHERE id=?'
    ).run(item.codigo, item.nombre, item.categoria, item.precio_usd, item.stock_disponible, item.stock_minimo, item.id);
  } else {
    db.prepare(
      'INSERT INTO repuestos (codigo, nombre, categoria, precio_usd, stock_disponible, stock_minimo) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(item.codigo, item.nombre, item.categoria || 'Repuesto', item.precio_usd, item.stock_disponible, item.stock_minimo || 1);
  }
  return { ok: true };
});

// --- ÓRDENES DE SERVICIO (LOCAL / DOMICILIO) Y VALIDACIÓN ---
ipcMain.handle('ordenes:listar', () => {
  return getDb().prepare(`
    SELECT o.*, c.nombre as cliente_nombre, c.telefono as cliente_telefono
    FROM ordenes_servicio o
    LEFT JOIN clientes c ON c.id = o.cliente_id
    ORDER BY o.id DESC
  `).all();
});

ipcMain.handle('ordenes:detalle', (_, ordenId) => {
  const db = getDb();
  const orden = db.prepare(`
    SELECT o.*, c.nombre as cliente_nombre, c.telefono as cliente_telefono, c.cedula_rif
    FROM ordenes_servicio o
    LEFT JOIN clientes c ON c.id = o.cliente_id
    WHERE o.id = ?
  `).get(ordenId);
  const items = db.prepare(`
    SELECT orp.*, r.nombre as repuesto_nombre, r.codigo as repuesto_codigo
    FROM orden_repuestos orp
    JOIN repuestos r ON r.id = orp.repuesto_id
    WHERE orp.orden_id = ?
  `).all(ordenId);
  return { orden, items };
});

ipcMain.handle('ordenes:crear', (_, payload) => {
  const db = getDb();
  const tx = db.transaction(() => {
    const codigo = 'ORD-' + Date.now().toString().slice(-6);
    const totalRepuestos = (payload.repuestos || []).reduce((acc, r) => acc + r.precio_unitario_usd * r.cantidad, 0);
    const totalUsd = Number(payload.mano_obra_usd || 0) + Number(payload.costo_traslado_usd || 0) + totalRepuestos;

    const res = db.prepare(`
      INSERT INTO ordenes_servicio (
        codigo_orden, cliente_id, equipo_descripcion, serial_imei, falla_reportada,
        tecnico_asignado, modalidad, direccion_visita, referencia_visita,
        costo_traslado_usd, mano_obra_usd, abono_usd, total_usd, tasa_aplicada_bs, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      codigo, payload.cliente_id, payload.equipo_descripcion, payload.serial_imei || '',
      payload.falla_reportada || '', payload.tecnico_asignado || '', payload.modalidad,
      payload.direccion_visita || '', payload.referencia_visita || '',
      Number(payload.costo_traslado_usd || 0), Number(payload.mano_obra_usd || 0),
      Number(payload.abono_usd || 0), totalUsd, Number(payload.tasa_aplicada_bs), 'RECIBIDO'
    );

    const ordenId = res.lastInsertRowid;
    const insRep = db.prepare('INSERT INTO orden_repuestos (orden_id, repuesto_id, cantidad, precio_unitario_usd, estado_stock) VALUES (?, ?, ?, ?, ?)');
    const updRes = db.prepare('UPDATE repuestos SET stock_reservado = stock_reservado + ? WHERE id = ?');

    for (const r of (payload.repuestos || [])) {
      insRep.run(ordenId, r.repuesto_id, r.cantidad, r.precio_unitario_usd, 'RESERVADO');
      updRes.run(r.cantidad, r.repuesto_id);
    }

    return { id: ordenId, codigo_orden: codigo };
  });

  return tx();
});

ipcMain.handle('ordenes:validarReparacion', (_, ordenId) => {
  const db = getDb();
  const tx = db.transaction(() => {
    const orden = db.prepare('SELECT * FROM ordenes_servicio WHERE id = ?').get(ordenId);
    if (!orden || orden.validada === 1) return { ok: false, error: 'La orden ya fue validada previamente.' };

    const items = db.prepare("SELECT * FROM orden_repuestos WHERE orden_id = ? AND estado_stock = 'RESERVADO'").all(ordenId);
    const descStock = db.prepare('UPDATE repuestos SET stock_disponible = stock_disponible - ?, stock_reservado = MAX(0, stock_reservado - ?) WHERE id = ?');
    const markItem = db.prepare("UPDATE orden_repuestos SET estado_stock = 'DESCONTADO' WHERE id = ?");

    for (const item of items) {
      descStock.run(item.cantidad, item.cantidad, item.repuesto_id);
      markItem.run(item.id);
    }

    db.prepare("UPDATE ordenes_servicio SET validada = 1, estado = 'VALIDADO', fecha_validacion = CURRENT_TIMESTAMP WHERE id = ?").run(ordenId);
    return { ok: true };
  });

  return tx();
});

ipcMain.handle('ordenes:cambiarEstado', (_, { ordenId, estado }) => {
  getDb().prepare('UPDATE ordenes_servicio SET estado = ? WHERE id = ?').run(estado, ordenId);
  return { ok: true };
});

// --- VENTAS DIRECTAS DE REPUESTOS ---
ipcMain.handle('ventas:crear', (_, payload) => {
  const db = getDb();
  const tx = db.transaction(() => {
    const codigo = 'VTA-' + Date.now().toString().slice(-6);
    const totalUsd = payload.items.reduce((acc, i) => acc + i.precio_unitario_usd * i.cantidad, 0);

    const res = db.prepare(
      'INSERT INTO ventas_directas (codigo_venta, cliente_id, total_usd, tasa_aplicada_bs, metodo_pago) VALUES (?, ?, ?, ?, ?)'
    ).run(codigo, payload.cliente_id || null, totalUsd, Number(payload.tasa_aplicada_bs), payload.metodo_pago || 'Efectivo');

    const ventaId = res.lastInsertRowid;
    const insItem = db.prepare('INSERT INTO venta_directa_items (venta_id, repuesto_id, cantidad, precio_unitario_usd) VALUES (?, ?, ?, ?)');
    const descStock = db.prepare('UPDATE repuestos SET stock_disponible = stock_disponible - ? WHERE id = ?');

    for (const item of payload.items) {
      insItem.run(ventaId, item.repuesto_id, item.cantidad, item.precio_unitario_usd);
      descStock.run(item.cantidad, item.repuesto_id);
    }

    return { id: ventaId, codigo_venta: codigo };
  });

  return tx();
});

// --- REGISTRO UNIFICADO CON BÚSQUEDA ---
ipcMain.handle('registro:buscar', (_, termino = '') => {
  const db = getDb();
  const like = `%${termino}%`;
  return db.prepare(`
    SELECT * FROM (
      SELECT
        'ORDEN' AS tipo,
        o.id AS id,
        o.codigo_orden AS codigo,
        o.modalidad AS subtipo,
        o.estado AS estado,
        o.validada AS validada,
        COALESCE(c.nombre, 'Sin cliente') AS cliente,
        COALESCE(c.telefono, '') AS telefono,
        o.equipo_descripcion || ' ' || COALESCE(o.serial_imei, '') AS detalle,
        o.total_usd AS total_usd,
        o.tasa_aplicada_bs AS tasa_bs,
        ROUND(o.total_usd * o.tasa_aplicada_bs, 2) AS total_bs,
        o.fecha_creacion AS fecha
      FROM ordenes_servicio o
      LEFT JOIN clientes c ON c.id = o.cliente_id

      UNION ALL

      SELECT
        'VENTA' AS tipo,
        v.id AS id,
        v.codigo_venta AS codigo,
        'MOSTRADOR' AS subtipo,
        'COMPLETADA' AS estado,
        1 AS validada,
        COALESCE(c.nombre, 'Cliente Mostrador') AS cliente,
        COALESCE(c.telefono, '') AS telefono,
        'Venta directa (' || v.metodo_pago || ')' AS detalle,
        v.total_usd AS total_usd,
        v.tasa_aplicada_bs AS tasa_bs,
        ROUND(v.total_usd * v.tasa_aplicada_bs, 2) AS total_bs,
        v.fecha_venta AS fecha
      FROM ventas_directas v
      LEFT JOIN clientes c ON c.id = v.cliente_id
    )
    WHERE codigo LIKE ? OR cliente LIKE ? OR telefono LIKE ? OR detalle LIKE ? OR estado LIKE ?
    ORDER BY fecha DESC
  `).all(like, like, like, like, like);
});

// --- PANEL ADMINISTRADOR ---
ipcMain.handle('admin:obtenerTodo', () => {
  const db = getDb();
  const configRows = db.prepare('SELECT * FROM config_sistema').all();
  const uiRows = db.prepare('SELECT * FROM personalizacion_ui').all();
  const auditoria = db.prepare('SELECT * FROM auditoria_cambios ORDER BY id DESC LIMIT 50').all();
  const config = Object.fromEntries(configRows.map(r => [r.clave, r.valor]));
  const ui = Object.fromEntries(uiRows.map(r => [r.clave_interna, r.etiqueta_visible]));
  return { config, ui, auditoria };
});

ipcMain.handle('admin:guardarConfig', (_, { config, ui }) => {
  const db = getDb();
  const upCfg = db.prepare('INSERT OR REPLACE INTO config_sistema (clave, valor) VALUES (?, ?)');
  const upUi = db.prepare('INSERT OR REPLACE INTO personalizacion_ui (clave_interna, etiqueta_visible) VALUES (?, ?)');

  if (config) Object.entries(config).forEach(([k, v]) => upCfg.run(k, String(v)));
  if (ui) Object.entries(ui).forEach(([k, v]) => upUi.run(k, String(v)));
  return { ok: true };
});

ipcMain.handle('admin:editarOrden', (_, orden) => {
  const db = getDb();
  const anterior = db.prepare('SELECT * FROM ordenes_servicio WHERE id = ?').get(orden.id);
  db.prepare(`
    UPDATE ordenes_servicio
    SET equipo_descripcion=?, serial_imei=?, tecnico_asignado=?, direccion_visita=?, mano_obra_usd=?, costo_traslado_usd=?, abono_usd=?, total_usd=?, estado=?
    WHERE id=?
  `).run(
    orden.equipo_descripcion, orden.serial_imei, orden.tecnico_asignado, orden.direccion_visita,
    orden.mano_obra_usd, orden.costo_traslado_usd, orden.abono_usd, orden.total_usd, orden.estado, orden.id
  );
  db.prepare('INSERT INTO auditoria_cambios (tabla, registro_id, accion, detalle) VALUES (?, ?, ?, ?)').run(
    'ordenes_servicio', String(orden.codigo_orden), 'EDITAR', `Anterior total: $${anterior.total_usd} -> Nuevo: $${orden.total_usd}`
  );
  return { ok: true };
});

ipcMain.handle('admin:eliminarRegistro', (_, { tipo, id, codigo }) => {
  const db = getDb();
  const tx = db.transaction(() => {
    if (tipo === 'ORDEN') {
      const items = db.prepare('SELECT * FROM orden_repuestos WHERE orden_id = ?').all(id);
      for (const it of items) {
        if (it.estado_stock === 'RESERVADO') {
          db.prepare('UPDATE repuestos SET stock_reservado = MAX(0, stock_reservado - ?) WHERE id = ?').run(it.cantidad, it.repuesto_id);
        } else if (it.estado_stock === 'DESCONTADO') {
          db.prepare('UPDATE repuestos SET stock_disponible = stock_disponible + ? WHERE id = ?').run(it.cantidad, it.repuesto_id);
        }
      }
      db.prepare('DELETE FROM orden_repuestos WHERE orden_id = ?').run(id);
      db.prepare('DELETE FROM ordenes_servicio WHERE id = ?').run(id);
    } else if (tipo === 'VENTA') {
      const items = db.prepare('SELECT * FROM venta_directa_items WHERE venta_id = ?').all(id);
      for (const it of items) {
        db.prepare('UPDATE repuestos SET stock_disponible = stock_disponible + ? WHERE id = ?').run(it.cantidad, it.repuesto_id);
      }
      db.prepare('DELETE FROM venta_directa_items WHERE venta_id = ?').run(id);
      db.prepare('DELETE FROM ventas_directas WHERE id = ?').run(id);
    }
    db.prepare('INSERT INTO auditoria_cambios (tabla, registro_id, accion, detalle) VALUES (?, ?, ?, ?)').run(
      tipo, String(codigo), 'ELIMINAR', 'Proceso eliminado por Administrador con reversión de inventario'
    );
  });
  tx();
  return { ok: true };
});

// --- REPORTE MENSUAL EN PDF (SOLO ADMINISTRADOR) ---
ipcMain.handle('admin:generarPdfMes', async (_, { mesAnio }) => {
  const db = getDb();
  const likeMes = `${mesAnio}%`;

  const ordenes = db.prepare(`
    SELECT o.codigo_orden AS codigo, 'REPARACION (' || o.modalidad || ')' AS tipo,
           COALESCE(c.nombre, 'Sin cliente') AS cliente, o.equipo_descripcion AS detalle,
           o.mano_obra_usd, o.costo_traslado_usd, o.total_usd, o.tasa_aplicada_bs,
           ROUND(o.total_usd * o.tasa_aplicada_bs, 2) AS total_bs,
           o.estado, o.fecha_creacion AS fecha
    FROM ordenes_servicio o
    LEFT JOIN clientes c ON c.id = o.cliente_id
    WHERE o.fecha_creacion LIKE ?
    ORDER BY o.fecha_creacion ASC
  `).all(likeMes);

  const ventas = db.prepare(`
    SELECT v.codigo_venta AS codigo, 'VENTA DIRECTA' AS tipo,
           COALESCE(c.nombre, 'Cliente Mostrador') AS cliente,
           'Venta de repuestos (' || v.metodo_pago || ')' AS detalle,
           0 AS mano_obra_usd, 0 AS costo_traslado_usd, v.total_usd, v.tasa_aplicada_bs,
           ROUND(v.total_usd * v.tasa_aplicada_bs, 2) AS total_bs,
           'COMPLETADA' AS estado, v.fecha_venta AS fecha
    FROM ventas_directas v
    LEFT JOIN clientes c ON c.id = v.cliente_id
    WHERE v.fecha_venta LIKE ?
    ORDER BY v.fecha_venta ASC
  `).all(likeMes);

  const filas = [...ordenes, ...ventas].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  const totalUsdMes = filas.reduce((acc, r) => acc + Number(r.total_usd || 0), 0);
  const totalBsMes = filas.reduce((acc, r) => acc + Number(r.total_bs || 0), 0);

  const htmlFilas = filas.map((r) => `
    <tr>
      <td>${r.codigo}</td>
      <td>${String(r.fecha).slice(0, 10)}</td>
      <td>${r.tipo}</td>
      <td>${r.cliente}</td>
      <td>${r.detalle}</td>
      <td style="text-align:right">$${Number(r.total_usd).toFixed(2)}</td>
      <td style="text-align:right">Bs. ${Number(r.total_bs).toFixed(2)}</td>
      <td>${r.estado}</td>
    </tr>
  `).join('');

  const htmlPdf = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Arial, sans-serif; font-size: 11px; color: #111; margin: 20px; }
      h1 { font-size: 18px; margin-bottom: 4px; }
      .meta { color: #555; margin-bottom: 14px; font-size: 11px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { border: 1px solid #ccc; padding: 6px; text-align: left; }
      th { background: #f1f5f9; }
      .resumen { margin-top: 16px; padding: 10px; background: #f8fafc; border: 1px solid #cbd5e1; font-size: 12px; }
    </style>
  </head>
  <body>
    <h1>Reporte Mensual de Transacciones — ${mesAnio}</h1>
    <div class="meta">Uso exclusivo de Administración • Generado el ${new Date().toLocaleString('es-VE')} • Total registros: ${filas.length}</div>
    <table>
      <thead>
        <tr>
          <th>Código</th>
          <th>Fecha</th>
          <th>Tipo</th>
          <th>Cliente</th>
          <th>Detalle</th>
          <th>Monto USD</th>
          <th>Monto Bs.</th>
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>
        ${htmlFilas || '<tr><td colspan="8" style="text-align:center">No hay transacciones registradas en este mes.</td></tr>'}
      </tbody>
    </table>
    <div class="resumen">
      <strong>Total del mes en USD:</strong> $${totalUsdMes.toFixed(2)} &nbsp;|&nbsp;
      <strong>Total del mes en Bs.:</strong> Bs. ${totalBsMes.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </div>
  </body>
  </html>`;

  const saveDialog = await dialog.showSaveDialog(mainWindow, {
    title: 'Guardar Reporte Mensual en PDF',
    defaultPath: path.join(app.getPath('documents'), `Reporte_Transacciones_${mesAnio}.pdf`),
    filters: [{ name: 'Archivo PDF', extensions: ['pdf'] }]
  });

  if (saveDialog.canceled || !saveDialog.filePath) {
    return { ok: false, error: 'Guardado cancelado' };
  }

  const pdfWin = new BrowserWindow({ show: false });
  await pdfWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(htmlPdf));
  const pdfBuffer = await pdfWin.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
  pdfWin.close();

  fs.writeFileSync(saveDialog.filePath, pdfBuffer);

  db.prepare('INSERT INTO auditoria_cambios (tabla, registro_id, accion, detalle) VALUES (?, ?, ?, ?)').run(
    'reporte_mensual', mesAnio, 'PDF', `Exportado PDF mensual (${filas.length} transacciones)`
  );

  return { ok: true, ruta: saveDialog.filePath };
});

// --- IMPRESIÓN TÉRMICA 58MM (FREMORT FRM-58D) ---
ipcMain.handle('impresora:listar', async () => {
  return await mainWindow.webContents.getPrintersAsync();
});

ipcMain.handle('impresora:imprimir58mm', async (_, { htmlTicket, deviceName }) => {
  const printWin = new BrowserWindow({ show: false, width: 260, height: 600 });
  await printWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(htmlTicket));

  return new Promise((resolve) => {
    printWin.webContents.print(
      {
        silent: Boolean(deviceName),
        deviceName: deviceName || '',
        printBackground: true,
        margins: { marginType: 'none' },
        pageSize: { width: 58000, height: 200000 }
      },
      (success, failureReason) => {
        printWin.close();
        resolve({ ok: success, error: failureReason });
      }
    );
  });
});

// --- RESPALDO DE BASE DE DATOS A USB ---
ipcMain.handle('db:respaldar', (_, destinoCarpeta) => {
  const nombre = `respaldo_servicio_tecnico_${new Date().toISOString().slice(0, 10)}.db`;
  const destino = path.join(destinoCarpeta, nombre);
  fs.copyFileSync(dbFilePath, destino);
  return { ok: true, destino };
});
