const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

let db;

function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'servicio_tecnico_electrodomesticos.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS tasas_cambio (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tasa_bs REAL NOT NULL,
      fuente TEXT DEFAULT 'MANUAL',
      fecha_vigencia TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS config_sistema (
      clave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS personalizacion_ui (
      clave_interna TEXT PRIMARY KEY,
      etiqueta_visible TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      telefono TEXT,
      cedula_rif TEXT,
      direccion TEXT,
      es_frecuente INTEGER DEFAULT 1,
      notas TEXT,
      creado_en TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS electrodomesticos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL,
      tipo_equipo TEXT NOT NULL,
      marca TEXT,
      modelo TEXT,
      serial_equipo TEXT,
      notas TEXT,
      creado_en TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    );

    CREATE TABLE IF NOT EXISTS repuestos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT UNIQUE NOT NULL,
      nombre TEXT NOT NULL,
      categoria TEXT DEFAULT 'Repuesto de Electrodoméstico',
      precio_usd REAL NOT NULL DEFAULT 0,
      stock_disponible INTEGER NOT NULL DEFAULT 0,
      stock_reservado INTEGER NOT NULL DEFAULT 0,
      stock_minimo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS catalogo_servicios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT UNIQUE NOT NULL,
      nombre TEXT NOT NULL,
      categoria TEXT DEFAULT 'Electrodomésticos',
      precio_base_usd REAL NOT NULL DEFAULT 0,
      comision_pct REAL NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS citas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_cita TEXT UNIQUE NOT NULL,
      cliente_id INTEGER NOT NULL,
      electrodomestico_id INTEGER,
      fecha_hora TEXT NOT NULL,
      modalidad TEXT NOT NULL CHECK (modalidad IN ('LOCAL', 'DOMICILIO')),
      direccion_visita TEXT,
      motivo TEXT,
      estado TEXT DEFAULT 'PROGRAMADA',
      creado_en TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id),
      FOREIGN KEY (electrodomestico_id) REFERENCES electrodomesticos(id)
    );

    CREATE TABLE IF NOT EXISTS presupuestos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_presupuesto TEXT UNIQUE NOT NULL,
      cliente_id INTEGER NOT NULL,
      electrodomestico_id INTEGER,
      equipo_resumen TEXT NOT NULL,
      falla_detectada TEXT,
      diagnostico_tecnico TEXT,
      mano_obra_usd REAL DEFAULT 0,
      repuestos_usd REAL DEFAULT 0,
      traslado_usd REAL DEFAULT 0,
      total_usd REAL DEFAULT 0,
      tasa_aplicada_bs REAL NOT NULL,
      estado TEXT DEFAULT 'PENDIENTE',
      fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id),
      FOREIGN KEY (electrodomestico_id) REFERENCES electrodomesticos(id)
    );

    CREATE TABLE IF NOT EXISTS ordenes_servicio (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_orden TEXT UNIQUE NOT NULL,
      cliente_id INTEGER NOT NULL,
      electrodomestico_id INTEGER,
      equipo_descripcion TEXT NOT NULL,
      serial_imei TEXT,
      falla_reportada TEXT,
      diagnostico_tecnico TEXT,
      tecnico_asignado TEXT,
      comision_pct REAL DEFAULT 0,
      modalidad TEXT NOT NULL CHECK (modalidad IN ('LOCAL', 'DOMICILIO')),
      direccion_visita TEXT,
      referencia_visita TEXT,
      costo_traslado_usd REAL DEFAULT 0,
      mano_obra_usd REAL DEFAULT 0,
      abono_usd REAL DEFAULT 0,
      total_usd REAL DEFAULT 0,
      tasa_aplicada_bs REAL NOT NULL,
      estado TEXT DEFAULT 'RECIBIDO',
      validada INTEGER DEFAULT 0,
      fecha_validacion TEXT,
      fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id),
      FOREIGN KEY (electrodomestico_id) REFERENCES electrodomesticos(id)
    );

    CREATE TABLE IF NOT EXISTS orden_repuestos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orden_id INTEGER NOT NULL,
      repuesto_id INTEGER NOT NULL,
      cantidad INTEGER NOT NULL DEFAULT 1,
      precio_unitario_usd REAL NOT NULL,
      estado_stock TEXT DEFAULT 'RESERVADO' CHECK (estado_stock IN ('RESERVADO', 'DESCONTADO', 'LIBERADO')),
      FOREIGN KEY (orden_id) REFERENCES ordenes_servicio(id),
      FOREIGN KEY (repuesto_id) REFERENCES repuestos(id)
    );

    CREATE TABLE IF NOT EXISTS ventas_directas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_venta TEXT UNIQUE NOT NULL,
      cliente_id INTEGER,
      total_usd REAL NOT NULL,
      abono_usd REAL DEFAULT 0,
      tasa_aplicada_bs REAL NOT NULL,
      metodo_pago TEXT DEFAULT 'Efectivo / Pago Móvil',
      fecha_venta TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    );

    CREATE TABLE IF NOT EXISTS venta_directa_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venta_id INTEGER NOT NULL,
      repuesto_id INTEGER NOT NULL,
      cantidad INTEGER NOT NULL,
      precio_unitario_usd REAL NOT NULL,
      FOREIGN KEY (venta_id) REFERENCES ventas_directas(id),
      FOREIGN KEY (repuesto_id) REFERENCES repuestos(id)
    );

    CREATE TABLE IF NOT EXISTS facturas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      numero_factura TEXT UNIQUE NOT NULL,
      cliente_id INTEGER,
      referencia_codigo TEXT,
      concepto TEXT NOT NULL,
      subtotal_usd REAL NOT NULL DEFAULT 0,
      impuesto_pct REAL NOT NULL DEFAULT 0,
      total_usd REAL NOT NULL DEFAULT 0,
      tasa_aplicada_bs REAL NOT NULL,
      estado TEXT DEFAULT 'EMITIDA',
      fecha_emision TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    );

    CREATE TABLE IF NOT EXISTS pagos_clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referencia_codigo TEXT NOT NULL,
      cliente_id INTEGER,
      monto_usd REAL NOT NULL,
      tasa_aplicada_bs REAL NOT NULL,
      metodo_pago TEXT DEFAULT 'Pago Móvil',
      tipo_registro TEXT DEFAULT 'PAGO',
      nota TEXT,
      fecha_pago TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    );

    CREATE TABLE IF NOT EXISTS gastos_taller (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      concepto TEXT NOT NULL,
      categoria TEXT DEFAULT 'Operativo',
      monto_usd REAL NOT NULL,
      tasa_aplicada_bs REAL NOT NULL,
      fecha_gasto TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS proveedores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      telefono TEXT,
      rif TEXT,
      contacto TEXT,
      notas TEXT
    );

    CREATE TABLE IF NOT EXISTS ordenes_compra (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_compra TEXT UNIQUE NOT NULL,
      proveedor_id INTEGER NOT NULL,
      repuesto_id INTEGER NOT NULL,
      cantidad INTEGER NOT NULL,
      costo_unitario_usd REAL NOT NULL,
      total_usd REAL NOT NULL,
      tasa_aplicada_bs REAL NOT NULL,
      estado TEXT DEFAULT 'RECIBIDA',
      fecha_compra TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (proveedor_id) REFERENCES proveedores(id),
      FOREIGN KEY (repuesto_id) REFERENCES repuestos(id)
    );

    CREATE TABLE IF NOT EXISTS auditoria_cambios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tabla TEXT NOT NULL,
      registro_id TEXT NOT NULL,
      accion TEXT NOT NULL,
      detalle TEXT,
      fecha_hora TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const tasaCount = db.prepare('SELECT COUNT(*) as c FROM tasas_cambio').get().c;
  if (tasaCount === 0) {
    db.prepare('INSERT INTO tasas_cambio (tasa_bs, fuente) VALUES (?, ?)').run(50.0, 'INICIAL');
  }

  const defaultsConfig = [
    ['taller_erp_id', 'TALLER-001'],
    ['taller_nombre', 'SERVICIO TÉCNICO DE ELECTRODOMÉSTICOS'],
    ['taller_rif', ''],
    ['taller_direccion', ''],
    ['admin_pin', 'tec2026'],
    ['impresora_nombre', 'FREMORT FRM-58D'],
    ['ticket_titulo', 'SERVICIO TÉCNICO DE ELECTRODOMÉSTICOS'],
    ['ticket_subtitulo', 'NOTA DE ENTREGA / COMPROBANTE DE SERVICIO (58MM)'],
    ['ticket_rif_tel', 'Tel: 0412-0000000 | Atención Local y Domicilio'],
    ['ticket_pie', 'Revise su electrodoméstico al retirar. Garantía sujeta a revisión técnica.'],
    ['ticket_mostrar_tasa', '0']
  ];
  const insertCfg = db.prepare('INSERT OR IGNORE INTO config_sistema (clave, valor) VALUES (?, ?)');
  defaultsConfig.forEach(([k, v]) => insertCfg.run(k, v));

  db.prepare("UPDATE config_sistema SET valor = 'tec2026' WHERE clave = 'admin_pin'").run();

  const defaultsUI = [
    ['area_recibido', 'Recibido en Taller / Visita'],
    ['area_diagnostico', 'En Diagnóstico'],
    ['area_reparacion', 'En Reparación'],
    ['area_validado', 'Validado y Listo'],
    ['area_entregado', 'Entregado'],
    ['campo_equipo', 'Electrodoméstico / Marca / Modelo'],
    ['campo_serial', 'Serial / Código de Equipo'],
    ['campo_tecnico', 'Técnico Asignado']
  ];
  const insertUI = db.prepare('INSERT OR IGNORE INTO personalizacion_ui (clave_interna, etiqueta_visible) VALUES (?, ?)');
  defaultsUI.forEach(([k, v]) => insertUI.run(k, v));

  return dbPath;
}

function getDb() {
  return db;
}

module.exports = { initDatabase, getDb };
