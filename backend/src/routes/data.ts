import { Router, Response } from "express";
import { requireAuth, AuthRequest, Restricciones } from "../middleware/auth";
import { getPool } from "../db";

export const dataRouter = Router();
dataRouter.use(requireAuth as any);

const EMPRESA_CANON_SQL = `CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END`;

dataRouter.get("/facturas", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { where, params } = buildFacturasWhere(req.query as any, [], req.user?.restricciones);
    const { rows } = await db.query(`SELECT * FROM facturas ${where} ORDER BY fecha DESC`, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener facturas" });
  }
});

dataRouter.get("/cc-saldos", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const conditions: string[] = [];
    const params: any[] = [];
    if (r.cc.length) { params.push(r.cc); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`) }
    if (r.dv.length) { params.push(r.dv); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`) }
    if (r.empresas.length) { params.push(r.empresas); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE ${EMPRESA_CANON_SQL} = ANY($${params.length}::text[]))`) }
    if (r.clientes.length) { params.push(r.clientes); conditions.push(`cliente = ANY($${params.length}::text[])`) }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await db.query(`SELECT * FROM cc_saldos ${where} ORDER BY saldo_actual DESC`, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener saldos" });
  }
});

dataRouter.get("/cc-movimientos-clientes", async (req: AuthRequest, res: Response) => {
  const { cc_incluir, cc_excluir, dv_incluir, dv_excluir, cliente_incluir, cliente_excluir } = req.query;
  const r = req.user!.restricciones;
  try {
    const db = getPool();
    const conditions: string[] = [];
    const params: any[] = [];

    // Restricciones del usuario (siempre se aplican)
    if (r.cc.length) { params.push(r.cc); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`) }
    if (r.dv.length) { params.push(r.dv); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`) }
    if (r.empresas.length) { params.push(r.empresas); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE ${EMPRESA_CANON_SQL} = ANY($${params.length}::text[]))`) }
    if (r.clientes.length) { params.push(r.clientes); conditions.push(`cliente = ANY($${params.length}::text[])`) }

    if (cc_incluir) {
      params.push((cc_incluir as string).split(","));
      conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`);
    }
    if (cc_excluir) {
      params.push((cc_excluir as string).split(","));
      conditions.push(`cliente NOT IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`);
    }
    if (dv_incluir) {
      params.push((dv_incluir as string).split(","));
      conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`);
    }
    if (dv_excluir) {
      params.push((dv_excluir as string).split(","));
      conditions.push(`cliente NOT IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`);
    }
    if (cliente_incluir) {
      params.push((cliente_incluir as string).split(","));
      conditions.push(`cliente = ANY($${params.length}::text[])`);
    }
    if (cliente_excluir) {
      params.push((cliente_excluir as string).split(","));
      conditions.push(`cliente != ALL($${params.length}::text[])`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await db.query(`
      SELECT DISTINCT ON (cliente) cliente, saldo
      FROM cc_movimientos
      ${where}
      ORDER BY cliente ASC, fecha DESC, id DESC
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener clientes" });
  }
});

dataRouter.get("/cc-movimientos", async (req: AuthRequest, res: Response) => {
  const { cliente } = req.query;
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    let query = "SELECT * FROM cc_movimientos";
    const params: any[] = [];
    const conditions: string[] = [];
    if (r.cc.length) { params.push(r.cc); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`) }
    if (r.dv.length) { params.push(r.dv); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`) }
    if (r.empresas.length) { params.push(r.empresas); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE ${EMPRESA_CANON_SQL} = ANY($${params.length}::text[]))`) }
    if (r.clientes.length) { params.push(r.clientes); conditions.push(`cliente = ANY($${params.length}::text[])`) }
    if (cliente) {
      params.push(cliente as string);
      conditions.push(`cliente = $${params.length}`);
    }
    if (conditions.length > 0) query += ` WHERE ${conditions.join(" AND ")}`;
    query += " ORDER BY fecha DESC";
    const { rows } = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener movimientos" });
  }
});

dataRouter.get("/cc-composicion", async (req: AuthRequest, res: Response) => {
  const { cc_incluir, cc_excluir, dv_incluir, dv_excluir, cliente_incluir, cliente_excluir } = req.query;
  const r = req.user!.restricciones;
  try {
    const db = getPool();
    const conditions: string[] = [];
    const params: any[] = [];

    // Restricciones del usuario (siempre se aplican)
    if (r.cc.length) { params.push(r.cc); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`) }
    if (r.dv.length) { params.push(r.dv); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`) }
    if (r.empresas.length) { params.push(r.empresas); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE ${EMPRESA_CANON_SQL} = ANY($${params.length}::text[]))`) }
    if (r.clientes.length) { params.push(r.clientes); conditions.push(`cliente = ANY($${params.length}::text[])`) }

    if (cc_incluir) {
      params.push((cc_incluir as string).split(","));
      conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`);
    }
    if (cc_excluir) {
      params.push((cc_excluir as string).split(","));
      conditions.push(`cliente NOT IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`);
    }
    if (dv_incluir) {
      params.push((dv_incluir as string).split(","));
      conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`);
    }
    if (dv_excluir) {
      params.push((dv_excluir as string).split(","));
      conditions.push(`cliente NOT IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`);
    }
    if (cliente_incluir) {
      params.push((cliente_incluir as string).split(","));
      conditions.push(`cliente = ANY($${params.length}::text[])`);
    }
    if (cliente_excluir) {
      params.push((cliente_excluir as string).split(","));
      conditions.push(`cliente != ALL($${params.length}::text[])`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await db.query(
      `SELECT * FROM cc_composicion ${where} ORDER BY saldo_abierto DESC`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener composición" });
  }
});

dataRouter.get("/dim-valores", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const conditions = ["dim_valor IS NOT NULL", "dim_valor != ''"];
    const params: any[] = [];
    if (r.dv.length > 0) { conditions.push(`dim_valor = ANY($1::text[])`); params.push(r.dv); }
    if (r.clientes.length > 0) { conditions.push(`cliente = ANY($${params.length + 1}::text[])`); params.push(r.clientes); }
    if (r.cc.length > 0) { conditions.push(`linea_negocio = ANY($${params.length + 1}::text[])`); params.push(r.cc); }
    if (r.empresas.length > 0) { conditions.push(`${EMPRESA_CANON_SQL} = ANY($${params.length + 1}::text[])`); params.push(r.empresas); }
    const { rows } = await db.query(`SELECT DISTINCT dim_valor FROM facturas WHERE ${conditions.join(" AND ")} ORDER BY dim_valor`, params);
    res.json(rows.map((row: any) => row.dim_valor));
  } catch (err) {
    res.status(500).json({ error: "Error al obtener dimensiones" });
  }
});

dataRouter.get("/centros-costo", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const conditions = ["linea_negocio IS NOT NULL", "linea_negocio != ''"];
    const params: any[] = [];
    if (r.cc.length > 0) { conditions.push(`linea_negocio = ANY($1::text[])`); params.push(r.cc); }
    if (r.clientes.length > 0) { conditions.push(`cliente = ANY($${params.length + 1}::text[])`); params.push(r.clientes); }
    if (r.dv.length > 0) { conditions.push(`dim_valor = ANY($${params.length + 1}::text[])`); params.push(r.dv); }
    if (r.empresas.length > 0) { conditions.push(`${EMPRESA_CANON_SQL} = ANY($${params.length + 1}::text[])`); params.push(r.empresas); }
    const { rows } = await db.query(`SELECT DISTINCT linea_negocio FROM facturas WHERE ${conditions.join(" AND ")} ORDER BY linea_negocio`, params);
    res.json(rows.map((row: any) => row.linea_negocio));
  } catch (err) {
    res.status(500).json({ error: "Error al obtener centros de costo" });
  }
});

dataRouter.get("/clientes", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const conditions = ["cliente IS NOT NULL", "cliente != ''"];
    const params: any[] = [];
    if (r.clientes.length > 0) { conditions.push(`cliente = ANY($1::text[])`); params.push(r.clientes); }
    if (r.cc.length > 0) { conditions.push(`linea_negocio = ANY($${params.length + 1}::text[])`); params.push(r.cc); }
    if (r.dv.length > 0) { conditions.push(`dim_valor = ANY($${params.length + 1}::text[])`); params.push(r.dv); }
    if (r.empresas.length > 0) { conditions.push(`${EMPRESA_CANON_SQL} = ANY($${params.length + 1}::text[])`); params.push(r.empresas); }
    const { rows } = await db.query(`SELECT DISTINCT cliente FROM facturas WHERE ${conditions.join(" AND ")} ORDER BY cliente`, params);
    res.json(rows.map((row: any) => row.cliente));
  } catch (err) {
    res.status(500).json({ error: "Error al obtener clientes" });
  }
});

dataRouter.get("/empresas", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const conditions = ["empresa IS NOT NULL", "empresa != ''"];
    const params: any[] = [];
    if (r.clientes.length > 0) { conditions.push(`cliente = ANY($${params.length + 1}::text[])`); params.push(r.clientes); }
    if (r.cc.length > 0) { conditions.push(`linea_negocio = ANY($${params.length + 1}::text[])`); params.push(r.cc); }
    if (r.dv.length > 0) { conditions.push(`dim_valor = ANY($${params.length + 1}::text[])`); params.push(r.dv); }
    if (r.empresas.length > 0) { conditions.push(`${EMPRESA_CANON_SQL} = ANY($${params.length + 1}::text[])`); params.push(r.empresas); }
    const { rows } = await db.query(
      `
        SELECT DISTINCT ${EMPRESA_CANON_SQL} as empresa
        FROM facturas
        WHERE ${conditions.join(" AND ")}
        ORDER BY 1
      `,
      params
    );
    res.json(rows.map((row: any) => row.empresa));
  } catch (err) {
    res.status(500).json({ error: "Error al obtener empresas" });
  }
});

function buildFacturasWhere(
  query: Record<string, any>,
  baseConditions: string[] = [],
  restricciones?: Restricciones
): { where: string; params: any[] } {
  const conditions = [...baseConditions];
  const params: any[] = [];
  let i = 1;

  // Aplicar restricciones del usuario primero (siempre se cumplen)
  const r = restricciones;
  if (r?.cc.length) { conditions.push(`linea_negocio = ANY($${i++}::text[])`); params.push(r.cc); }
  if (r?.dv.length) { conditions.push(`dim_valor = ANY($${i++}::text[])`); params.push(r.dv); }
  if (r?.empresas.length) { conditions.push(`${EMPRESA_CANON_SQL} = ANY($${i++}::text[])`); params.push(r.empresas); }
  if (r?.clientes.length) { conditions.push(`cliente = ANY($${i++}::text[])`); params.push(r.clientes); }

  if (query.fecha_desde) {
    conditions.push(`fecha >= $${i++}::date`);
    params.push(`${query.fecha_desde}-01`);
  }
  if (query.fecha_hasta) {
    conditions.push(`fecha < ($${i++}::date + INTERVAL '1 month')`);
    params.push(`${query.fecha_hasta}-01`);
  }
  if (query.cc_incluir) {
    const list = (query.cc_incluir as string).split(",").map((s: string) => s.trim()).filter(Boolean);
    if (list.length) {
      conditions.push(`linea_negocio = ANY($${i++}::text[])`);
      params.push(list);
    }
  }
  if (query.cc_excluir) {
    const list = (query.cc_excluir as string).split(",").map((s: string) => s.trim()).filter(Boolean);
    if (list.length) {
      conditions.push(`(linea_negocio IS NULL OR linea_negocio != ALL($${i++}::text[]))`);
      params.push(list);
    }
  }
  if (query.dv_incluir) {
    const list = (query.dv_incluir as string).split(",").map((s: string) => s.trim()).filter(Boolean);
    if (list.length) {
      conditions.push(`dim_valor = ANY($${i++}::text[])`);
      params.push(list);
    }
  }
  if (query.dv_excluir) {
    const list = (query.dv_excluir as string).split(",").map((s: string) => s.trim()).filter(Boolean);
    if (list.length) {
      conditions.push(`(dim_valor IS NULL OR dim_valor != ALL($${i++}::text[]))`);
      params.push(list);
    }
  }
  if (query.cliente_incluir) {
    const list = (query.cliente_incluir as string).split(",").map((s: string) => s.trim()).filter(Boolean);
    if (list.length) {
      conditions.push(`cliente = ANY($${i++}::text[])`);
      params.push(list);
    }
  }
  if (query.cliente_excluir) {
    const list = (query.cliente_excluir as string).split(",").map((s: string) => s.trim()).filter(Boolean);
    if (list.length) {
      conditions.push(`(cliente IS NULL OR cliente != ALL($${i++}::text[]))`);
      params.push(list);
    }
  }
  if (query.cliente) {
    conditions.push(`cliente = $${i++}`);
    params.push(query.cliente as string);
  }
  return {
    where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

dataRouter.get("/kpis", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { where, params } = buildFacturasWhere(req.query as any, [], req.user?.restricciones);

    const [factRes, saldosRes, vencRes] = await Promise.all([
      db.query(`
        SELECT
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as total_facturado,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE 0 END) as total_usd,
          SUM(CASE WHEN es_nota_credito THEN monto_total_ars ELSE 0 END) as total_nc,
          SUM(importe_pendiente) as pendiente_total
        FROM facturas ${where}
      `, params),
      db.query(`SELECT SUM(saldo_actual) as deuda_total FROM cc_saldos`),
      db.query(`SELECT SUM(saldo_vencido) as deuda_vencida FROM cc_saldos WHERE saldo_vencido > 0`),
    ]);

    const fact = factRes.rows[0];
    const deuda_total = parseFloat(saldosRes.rows[0].deuda_total || "0");
    const deuda_vencida = parseFloat(vencRes.rows[0].deuda_vencida || "0");
    const total_facturado = parseFloat(fact.total_facturado || "0");

    res.json({
      total_facturado,
      total_usd: parseFloat(fact.total_usd || "0"),
      total_nc: parseFloat(fact.total_nc || "0"),
      pendiente_total: parseFloat(fact.pendiente_total || "0"),
      deuda_total,
      deuda_vencida,
      overdue_ratio: deuda_total > 0 ? (deuda_vencida / deuda_total) * 100 : 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al calcular KPIs" });
  }
});

dataRouter.get("/facturacion-mix-cc", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { where, params } = buildFacturasWhere(req.query as any, ["fecha IS NOT NULL", "NOT es_nota_credito"], req.user?.restricciones);
    const { rows } = await db.query(`
      SELECT
        TO_CHAR(fecha, 'YYYY-MM') as mes,
        COALESCE(NULLIF(linea_negocio, ''), 'Sin clasificar') as linea_negocio,
        SUM(monto_total_ars) as total_ars
      FROM facturas
      ${where}
      GROUP BY TO_CHAR(fecha, 'YYYY-MM'), COALESCE(NULLIF(linea_negocio, ''), 'Sin clasificar')
      ORDER BY 1, 3 DESC
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener mix por CC" });
  }
});

dataRouter.get("/facturacion-mensual", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { where, params } = buildFacturasWhere(req.query as any, ["fecha IS NOT NULL"], req.user?.restricciones);
    const { rows } = await db.query(`
      SELECT
        TO_CHAR(fecha, 'YYYY-MM') as mes,
        CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END as empresa,
        SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as facturado_ars,
        SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE 0 END) as facturado_usd,
        SUM(CASE WHEN es_nota_credito THEN monto_total_ars ELSE 0 END) as nc_ars,
        COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as cantidad_facturas
      FROM facturas
      ${where}
      GROUP BY TO_CHAR(fecha, 'YYYY-MM'), CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END
      ORDER BY 1, 2
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener facturación mensual" });
  }
});

dataRouter.get("/facturacion-detalle-mes", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { mes, empresa } = req.query as Record<string, string>;
    if (!mes || !empresa) {
      return res.status(400).json({ error: "Parámetros requeridos: mes, empresa" });
    }

    // Condición de mes y empresa según normalización S.A. / LLC
    const empresaCondition = empresa === "TIARG LLC"
      ? `TO_CHAR(fecha, 'YYYY-MM') = $1 AND empresa NOT ILIKE '%S.A.%'`
      : `TO_CHAR(fecha, 'YYYY-MM') = $1 AND empresa ILIKE $2`;
    const empresaParams = empresa === "TIARG LLC" ? [mes] : [mes, `${empresa}%`];

    // Usar buildFacturasWhere para aplicar restricciones del usuario + filtros globales
    const { where: restrictWhere, params: restrictParams } = buildFacturasWhere(
      req.query as any,
      [],
      req.user?.restricciones
    );

    // Combinar: empresa + restricciones. restrictWhere ya incluye cc/dv/cliente filters.
    // Necesitamos combinar los params correctamente.
    const extraConditions = restrictWhere.replace(/^WHERE\s*/i, "").replace(/^\s*$/, "");
    const allConditions = [empresaCondition];
    const allParams = [...empresaParams];

    // Agregar condiciones de restricciones (reindexar $N)
    if (extraConditions) {
      const offset = allParams.length;
      const reindexed = extraConditions.replace(/\$(\d+)/g, (_, n) => `$${parseInt(n) + offset}`);
      allConditions.push(reindexed);
      allParams.push(...restrictParams);
    }

    const baseWhere = allConditions.join(" AND ");
    const baseParams = allParams;

    const [resumenRes, clientesRes, lineaRes] = await Promise.all([
      db.query(`
        SELECT
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as facturado_ars,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE 0 END) as facturado_usd,
          SUM(CASE WHEN es_nota_credito THEN monto_total_ars ELSE 0 END) as nc_ars,
          SUM(importe_pendiente) as pendiente,
          COUNT(DISTINCT CASE WHEN NOT es_nota_credito THEN cliente END) as clientes_activos,
          COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as cantidad_facturas
        FROM facturas WHERE ${baseWhere}
      `, baseParams),
      db.query(`
        SELECT
          cliente,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as ars,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE 0 END) as usd,
          COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as facturas,
          SUM(importe_pendiente) as pendiente
        FROM facturas WHERE ${baseWhere}
        GROUP BY cliente ORDER BY ars DESC LIMIT 10
      `, baseParams),
      db.query(`
        SELECT
          COALESCE(NULLIF(linea_negocio, ''), 'Sin clasificar') as linea_negocio,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as ars,
          COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as facturas
        FROM facturas WHERE ${baseWhere}
        GROUP BY COALESCE(NULLIF(linea_negocio, ''), 'Sin clasificar')
        ORDER BY ars DESC
      `, baseParams),
    ]);

    res.json({
      resumen: resumenRes.rows[0],
      top_clientes: clientesRes.rows,
      por_linea: lineaRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener detalle de mes" });
  }
});

dataRouter.get("/facturacion-cliente", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { cliente, fecha_desde, fecha_hasta, cc_incluir, cc_excluir, dv_incluir, dv_excluir } = req.query as Record<string, string>;
    const r = req.user?.restricciones;
    if (!cliente) return res.status(400).json({ error: "Parámetro requerido: cliente" });

    const params: any[] = [cliente];
    let where = `cliente = $1`;
    let i = 2;
    if (fecha_desde) { where += ` AND fecha >= $${i++}::date`; params.push(`${fecha_desde}-01`); }
    if (fecha_hasta) { where += ` AND fecha < ($${i++}::date + INTERVAL '1 month')`; params.push(`${fecha_hasta}-01`); }
    if (cc_incluir) {
      const list = cc_incluir.split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length) { where += ` AND linea_negocio = ANY($${i++}::text[])`; params.push(list); }
    } else if (cc_excluir) {
      const list = cc_excluir.split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length) { where += ` AND (linea_negocio IS NULL OR linea_negocio != ALL($${i++}::text[]))`; params.push(list); }
    }
    if (dv_incluir) {
      const list = dv_incluir.split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length) { where += ` AND dim_valor = ANY($${i++}::text[])`; params.push(list); }
    } else if (dv_excluir) {
      const list = dv_excluir.split(",").map((s) => s.trim()).filter(Boolean);
      if (list.length) { where += ` AND (dim_valor IS NULL OR dim_valor != ALL($${i++}::text[]))`; params.push(list); }
    }
    if (r?.cc.length) { where += ` AND linea_negocio = ANY($${i++}::text[])`; params.push(r.cc); }
    if (r?.dv.length) { where += ` AND dim_valor = ANY($${i++}::text[])`; params.push(r.dv); }
    if (r?.empresas.length) { where += ` AND ${EMPRESA_CANON_SQL} = ANY($${i++}::text[])`; params.push(r.empresas); }
    if (r?.clientes.length) { where += ` AND cliente = ANY($${i++}::text[])`; params.push(r.clientes); }

    const [resumenRes, mensualRes, lineaRes, facturasRes] = await Promise.all([
      db.query(`
        SELECT
          CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END as empresa,
          razon_social,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as facturado_ars,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE 0 END) as facturado_usd,
          SUM(CASE WHEN es_nota_credito THEN monto_total_ars ELSE 0 END) as nc_ars,
          SUM(importe_pendiente) as pendiente,
          COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as cantidad_facturas
        FROM facturas WHERE ${where}
        GROUP BY CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END, razon_social ORDER BY facturado_ars DESC
      `, params),
      db.query(`
        SELECT
          TO_CHAR(fecha, 'YYYY-MM') as mes,
          CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END as empresa,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as facturado_ars,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE 0 END) as facturado_usd,
          SUM(CASE WHEN es_nota_credito THEN monto_total_ars ELSE 0 END) as nc_ars,
          COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as cantidad_facturas
        FROM facturas WHERE ${where} AND fecha IS NOT NULL
        GROUP BY TO_CHAR(fecha, 'YYYY-MM'), CASE WHEN empresa ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END ORDER BY 1, 2
      `, params),
      db.query(`
        SELECT
          COALESCE(NULLIF(linea_negocio,''), 'Sin clasificar') as linea_negocio,
          SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE 0 END) as ars,
          COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as facturas
        FROM facturas WHERE ${where}
        GROUP BY COALESCE(NULLIF(linea_negocio,''), 'Sin clasificar')
        ORDER BY ars DESC
      `, params),
      db.query(`
        SELECT
          COALESCE(NULLIF(numero,''), documento) as numero,
          documento,
          MIN(fecha) as fecha,
          MAX(linea_negocio) as linea_negocio,
          MAX(dim_valor) as dim_valor,
          MAX(condicion_pago) as condicion_pago,
          CASE WHEN MAX(empresa) ILIKE '%LLC%' THEN 'TIARG LLC' ELSE 'TIARG S.A.' END as empresa,
          SUM(monto_total_ars) as monto_total_ars,
          SUM(monto_usd) as monto_usd,
          SUM(importe_pendiente) as importe_pendiente,
          bool_or(es_nota_credito) as es_nota_credito,
          MAX(moneda_iso) as moneda_iso
        FROM facturas WHERE ${where}
        GROUP BY COALESCE(NULLIF(numero,''), documento), documento
        ORDER BY MIN(fecha) DESC LIMIT 200
      `, params),
    ]);

    res.json({
      resumen: resumenRes.rows,
      mensual: mensualRes.rows,
      por_linea: lineaRes.rows,
      facturas: facturasRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener detalle de cliente" });
  }
});

dataRouter.get("/facturacion-por-cliente", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { where, params } = buildFacturasWhere(req.query as any, [], req.user?.restricciones);
    const { rows } = await db.query(`
      SELECT
        cliente,
        empresa,
        razon_social,
        SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE -monto_total_ars END) as total_ars,
        SUM(CASE WHEN NOT es_nota_credito THEN monto_usd ELSE -monto_usd END) as total_usd,
        COUNT(CASE WHEN NOT es_nota_credito THEN 1 END) as cantidad_facturas
      FROM facturas
      ${where}
      GROUP BY cliente, empresa, razon_social
      ORDER BY total_ars DESC
      LIMIT 50
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener facturación por cliente" });
  }
});

dataRouter.get("/aging-summary", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const conditions = ["saldo_actual > 0"];
    const params: any[] = [];
    if (r.cc.length) { params.push(r.cc); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`) }
    if (r.dv.length) { params.push(r.dv); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`) }
    if (r.empresas.length) { params.push(r.empresas); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE ${EMPRESA_CANON_SQL} = ANY($${params.length}::text[]))`) }
    if (r.clientes.length) { params.push(r.clientes); conditions.push(`cliente = ANY($${params.length}::text[])`) }
    const { rows } = await db.query(`
      SELECT aging, COUNT(*) as clientes, SUM(saldo_actual) as total
      FROM cc_saldos
      WHERE ${conditions.join(" AND ")}
      GROUP BY aging
      ORDER BY aging
    `, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener aging" });
  }
});

dataRouter.get("/meta", async (_req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const { rows } = await db.query("SELECT key, value, updated_at FROM etl_meta");
    const meta: Record<string, unknown> = {};
    rows.forEach((r) => { meta[r.key] = r.value; });
    res.json(meta);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener meta" });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Cobranzas (solo lectura sobre cc_composicion + facturas).
// Días y vencimientos se calculan contra la FECHA DE CORTE (día de la última carga
// de Composición, hora Argentina), no contra NOW(): los datos son un export.
// ─────────────────────────────────────────────────────────────────────────────

const COBRANZAS_CORTE_SQL = `COALESCE(
  (SELECT ((value->>'timestamp')::timestamptz AT TIME ZONE 'America/Argentina/Buenos_Aires')::date
     FROM etl_meta WHERE key = 'composicion_ultima_actualizacion'),
  (SELECT updated_at::date FROM etl_meta WHERE key = 'composicion_ultima_actualizacion'),
  CURRENT_DATE
)`;

/** Mismo scoping que /cc-composicion: restricciones del usuario + filtros globales cc/dv/cliente. */
function buildCobranzasCompWhere(query: Record<string, any>, r: Restricciones): { conditions: string[]; params: any[] } {
  const conditions: string[] = [];
  const params: any[] = [];

  if (r.cc.length) { params.push(r.cc); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`) }
  if (r.dv.length) { params.push(r.dv); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`) }
  if (r.empresas.length) { params.push(r.empresas); conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE ${EMPRESA_CANON_SQL} = ANY($${params.length}::text[]))`) }
  if (r.clientes.length) { params.push(r.clientes); conditions.push(`cliente = ANY($${params.length}::text[])`) }

  const { cc_incluir, cc_excluir, dv_incluir, dv_excluir, cliente_incluir, cliente_excluir } = query;
  if (cc_incluir) {
    params.push((cc_incluir as string).split(","));
    conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`);
  }
  if (cc_excluir) {
    params.push((cc_excluir as string).split(","));
    conditions.push(`cliente NOT IN (SELECT DISTINCT cliente FROM facturas WHERE linea_negocio = ANY($${params.length}))`);
  }
  if (dv_incluir) {
    params.push((dv_incluir as string).split(","));
    conditions.push(`cliente IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`);
  }
  if (dv_excluir) {
    params.push((dv_excluir as string).split(","));
    conditions.push(`cliente NOT IN (SELECT DISTINCT cliente FROM facturas WHERE dim_valor = ANY($${params.length}))`);
  }
  if (cliente_incluir) {
    params.push((cliente_incluir as string).split(","));
    conditions.push(`cliente = ANY($${params.length}::text[])`);
  }
  if (cliente_excluir) {
    params.push((cliente_excluir as string).split(","));
    conditions.push(`cliente != ALL($${params.length}::text[])`);
  }
  return { conditions, params };
}

/**
 * CTEs "corte", "items" e "items_t": cada comprobante abierto con días de mora recalculados a la
 * fecha de corte. dias > 0 = vencido; dias_a_vencer >= 0 = por vencer (NULL si no hay vencimiento).
 */
function cobranzasItemsCte(where: string): string {
  return `
    corte AS (SELECT ${COBRANZAS_CORTE_SQL} AS fecha),
    items AS (
      SELECT
        c.cliente, c.centro_costo, c.documento_ref, c.fecha_emision_comp, c.venc_comp,
        c.saldo_abierto::numeric AS saldo,
        CASE WHEN c.venc_comp IS NOT NULL THEN GREATEST((SELECT fecha FROM corte) - c.venc_comp, 0)
             ELSE COALESCE(c.dias_vencido_item, 0) END AS dias,
        CASE WHEN c.venc_comp IS NOT NULL AND c.venc_comp >= (SELECT fecha FROM corte)
             THEN c.venc_comp - (SELECT fecha FROM corte) ELSE NULL END AS dias_a_vencer
      FROM cc_composicion c
      ${where}
    ),
    items_t AS (
      SELECT *,
        CASE WHEN dias <= 0 THEN 'Al día'
             WHEN dias <= 30 THEN '1–30 días'
             WHEN dias <= 60 THEN '31–60 días'
             WHEN dias <= 90 THEN '61–90 días'
             ELSE '+90 días' END AS tramo
      FROM items
    )`;
}

/**
 * GET /data/cobranzas-resumen
 * Params (opcionales, mismos que /cc-composicion): cc_incluir, cc_excluir, dv_incluir, dv_excluir,
 * cliente_incluir, cliente_excluir. No usa fecha_desde/fecha_hasta (la cartera es una foto al corte).
 */
dataRouter.get("/cobranzas-resumen", async (req: AuthRequest, res: Response) => {
  try {
    const db = getPool();
    const r = req.user!.restricciones;
    const { conditions, params } = buildCobranzasCompWhere(req.query as any, r);
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const cte = `WITH ${cobranzasItemsCte(where)}`;

    // Facturación neta de los 90 días previos al corte, con el mismo scoping que el resto de facturas.
    const { fecha_desde: _fd, fecha_hasta: _fh, ...factQuery } = req.query as Record<string, any>;
    const fact = buildFacturasWhere(
      factQuery,
      [`fecha > (${COBRANZAS_CORTE_SQL}) - 90`, `fecha <= (${COBRANZAS_CORTE_SQL})`],
      r
    );

    const [corteRes, kpiRes, agingRes, semanaRes, clientesRes, factRes] = await Promise.all([
      db.query(`SELECT TO_CHAR(${COBRANZAS_CORTE_SQL}, 'YYYY-MM-DD') AS fecha,
                       EXISTS (SELECT 1 FROM etl_meta WHERE key = 'composicion_ultima_actualizacion') AS tiene_meta`),
      db.query(`${cte}
        SELECT
          COALESCE(SUM(saldo), 0) AS deuda_total,
          COALESCE(SUM(CASE WHEN dias > 0 THEN saldo ELSE 0 END), 0) AS deuda_vencida,
          COALESCE(SUM(CASE WHEN dias > 90 THEN saldo ELSE 0 END), 0) AS deuda_90,
          COUNT(DISTINCT cliente) AS clientes,
          COUNT(DISTINCT CASE WHEN dias > 0 THEN cliente END) AS clientes_vencidos,
          COUNT(*) AS comprobantes,
          COALESCE(SUM(CASE WHEN dias_a_vencer BETWEEN 0 AND 7 THEN saldo ELSE 0 END), 0) AS vence_7,
          COALESCE(SUM(CASE WHEN dias_a_vencer BETWEEN 0 AND 15 THEN saldo ELSE 0 END), 0) AS vence_15,
          COALESCE(SUM(CASE WHEN dias_a_vencer BETWEEN 0 AND 30 THEN saldo ELSE 0 END), 0) AS vence_30,
          COALESCE(SUM(CASE WHEN dias > 0 THEN saldo * dias ELSE 0 END) / NULLIF(SUM(CASE WHEN dias > 0 THEN saldo ELSE 0 END), 0), 0) AS dias_promedio_mora
        FROM items_t`, params),
      db.query(`${cte}
        SELECT tramo, COUNT(DISTINCT cliente) AS clientes, COUNT(*) AS comprobantes, SUM(saldo) AS total
        FROM items_t GROUP BY tramo`, params),
      db.query(`${cte}
        SELECT
          CASE WHEN dias > 0 THEN -1
               WHEN dias_a_vencer IS NULL THEN -2
               WHEN dias_a_vencer >= 84 THEN 12
               ELSE FLOOR(dias_a_vencer / 7)::int END AS semana,
          COUNT(*) AS comprobantes, SUM(saldo) AS total
        FROM items_t GROUP BY 1 ORDER BY 1`, params),
      db.query(`${cte}
        SELECT
          cliente,
          SUM(saldo) AS total,
          SUM(CASE WHEN dias > 0 THEN saldo ELSE 0 END) AS vencido,
          SUM(CASE WHEN tramo = 'Al día' THEN saldo ELSE 0 END) AS t_al_dia,
          SUM(CASE WHEN tramo = '1–30 días' THEN saldo ELSE 0 END) AS t_1_30,
          SUM(CASE WHEN tramo = '31–60 días' THEN saldo ELSE 0 END) AS t_31_60,
          SUM(CASE WHEN tramo = '61–90 días' THEN saldo ELSE 0 END) AS t_61_90,
          SUM(CASE WHEN tramo = '+90 días' THEN saldo ELSE 0 END) AS t_90,
          SUM(CASE WHEN dias_a_vencer BETWEEN 0 AND 7 THEN saldo ELSE 0 END) AS vence_7,
          SUM(CASE WHEN dias_a_vencer BETWEEN 0 AND 15 THEN saldo ELSE 0 END) AS vence_15,
          SUM(CASE WHEN dias_a_vencer BETWEEN 0 AND 30 THEN saldo ELSE 0 END) AS vence_30,
          TO_CHAR(MIN(CASE WHEN dias_a_vencer IS NOT NULL THEN venc_comp END), 'YYYY-MM-DD') AS proximo_venc,
          MAX(dias) AS dias_max,
          COUNT(*) AS comprobantes
        FROM items_t
        GROUP BY cliente
        ORDER BY total DESC`, params),
      db.query(`
        SELECT COALESCE(SUM(CASE WHEN NOT es_nota_credito THEN monto_total_ars ELSE -monto_total_ars END), 0) AS facturado_90d
        FROM facturas ${fact.where}`, fact.params),
    ]);

    const k = kpiRes.rows[0];
    const n = (v: unknown) => parseFloat(String(v ?? "0")) || 0;
    const deuda_total = n(k.deuda_total);
    const facturado_90d = n(factRes.rows[0].facturado_90d);
    const dso = facturado_90d > 0 && deuda_total > 0 ? (deuda_total / facturado_90d) * 90 : null;

    res.json({
      fecha_corte: corteRes.rows[0].fecha,
      tiene_carga: !!corteRes.rows[0].tiene_meta,
      kpis: {
        deuda_total,
        deuda_vencida: n(k.deuda_vencida),
        deuda_90: n(k.deuda_90),
        pct_vencido: deuda_total > 0 ? (n(k.deuda_vencida) / deuda_total) * 100 : 0,
        clientes: parseInt(k.clientes, 10) || 0,
        clientes_vencidos: parseInt(k.clientes_vencidos, 10) || 0,
        comprobantes: parseInt(k.comprobantes, 10) || 0,
        vence_7: n(k.vence_7),
        vence_15: n(k.vence_15),
        vence_30: n(k.vence_30),
        dias_promedio_mora: n(k.dias_promedio_mora),
        facturado_90d,
        dso,
      },
      aging: agingRes.rows.map((a) => ({
        tramo: a.tramo,
        total: n(a.total),
        clientes: parseInt(a.clientes, 10) || 0,
        comprobantes: parseInt(a.comprobantes, 10) || 0,
      })),
      proyeccion: semanaRes.rows.map((s) => ({
        semana: parseInt(s.semana, 10),
        total: n(s.total),
        comprobantes: parseInt(s.comprobantes, 10) || 0,
      })),
      clientes: clientesRes.rows.map((c) => ({
        cliente: c.cliente,
        total: n(c.total),
        vencido: n(c.vencido),
        tramos: {
          "Al día": n(c.t_al_dia),
          "1–30 días": n(c.t_1_30),
          "31–60 días": n(c.t_31_60),
          "61–90 días": n(c.t_61_90),
          "+90 días": n(c.t_90),
        },
        vence_7: n(c.vence_7),
        vence_15: n(c.vence_15),
        vence_30: n(c.vence_30),
        proximo_venc: c.proximo_venc,
        dias_max: parseInt(c.dias_max, 10) || 0,
        comprobantes: parseInt(c.comprobantes, 10) || 0,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener resumen de cobranzas" });
  }
});

/**
 * GET /data/cobranzas-cliente?cliente=...
 * Comprobantes abiertos de un cliente con días recalculados al corte. Mismo scoping que /cc-composicion.
 */
dataRouter.get("/cobranzas-cliente", async (req: AuthRequest, res: Response) => {
  const cliente = String(req.query.cliente ?? "").trim();
  if (!cliente) { res.status(400).json({ error: "Falta el parámetro cliente" }); return; }
  try {
    const db = getPool();
    const { conditions, params } = buildCobranzasCompWhere(req.query as any, req.user!.restricciones);
    params.push(cliente);
    conditions.push(`cliente = $${params.length}`);
    const where = `WHERE ${conditions.join(" AND ")}`;
    const { rows } = await db.query(`WITH ${cobranzasItemsCte(where)}
      SELECT documento_ref, centro_costo,
             TO_CHAR(fecha_emision_comp, 'YYYY-MM-DD') AS fecha_emision,
             TO_CHAR(venc_comp, 'YYYY-MM-DD') AS vencimiento,
             saldo, dias, dias_a_vencer, tramo
      FROM items_t
      ORDER BY dias DESC, venc_comp NULLS LAST, saldo DESC`, params);
    res.json(rows.map((x) => ({
      ...x,
      saldo: parseFloat(x.saldo) || 0,
      dias: parseInt(x.dias, 10) || 0,
      dias_a_vencer: x.dias_a_vencer == null ? null : parseInt(x.dias_a_vencer, 10),
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al obtener comprobantes del cliente" });
  }
});
