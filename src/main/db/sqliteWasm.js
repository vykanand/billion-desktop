const fs = require('fs');
const path = require('path');

async function createDbClient(dbPath) {
  // lazy require to avoid loading when not needed
  const initSqlJs = require('sql.js');
  // determine base path for sql.js distribution files. `require.resolve('sql.js')` often points
  // into the package's `dist` folder; use its dirname as the base for locateFile so we don't
  // produce duplicated `dist/dist` paths.
  const sqljsResolved = require.resolve('sql.js');
  const sqljsBase = path.dirname(sqljsResolved);
  const SQL = await initSqlJs({ locateFile: (file) => path.join(sqljsBase, file) });

  let buffer = null;
  try {
    if (fs.existsSync(dbPath)) {
      buffer = fs.readFileSync(dbPath);
      // If the file is empty, treat as no DB
      if (!buffer || buffer.length === 0) buffer = null;
    }
  } catch (e) {
    buffer = null;
  }

  const db = buffer ? new SQL.Database(new Uint8Array(buffer)) : new SQL.Database();

  function save() {
    try {
      const data = db.export();
      fs.writeFileSync(dbPath, Buffer.from(data));
    } catch (e) {
      console.warn('Failed to persist sqlite wasm DB:', e && e.message ? e.message : e);
    }
  }

  function all(sql, params = []) {
    const stmt = db.prepare(sql);
    try {
      if (params && params.length) stmt.bind(params);
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      return rows;
    } finally {
      stmt.free();
    }
  }

  function get(sql, params = []) {
    const stmt = db.prepare(sql);
    try {
      if (params && params.length) stmt.bind(params);
      if (stmt.step()) return stmt.getAsObject();
      return null;
    } finally {
      stmt.free();
    }
  }

  function run(sql, params = []) {
    const stmt = db.prepare(sql);
    try {
      if (params && params.length) stmt.bind(params);
      const result = stmt.run();
      // persist after any write
      save();
      return result;
    } finally {
      stmt.free();
    }
  }

  function exec(sql) {
    const res = db.exec(sql);
    // persist schema changes
    save();
    return res;
  }

  // Run a callback inside a transaction. Commits on success, rolls back on error.
  function transaction(cb) {
    let began = false;
    try {
      db.exec('BEGIN');
      began = true;
      const result = cb();
      db.exec('COMMIT');
      // persist after transaction
      save();
      return result;
    } catch (e) {
      if (began) {
        try { db.exec('ROLLBACK'); } catch (_) {}
      }
      throw e;
    }
  }

  return {
    db,
    all,
    get,
    run,
    exec,
    transaction,
    save,
    export: () => db.export(),
    close: () => { db.close(); },
    // expose the db file path for callers that need it (e.g. migrations)
    dbPath
  };
}

module.exports = { createDbClient };
