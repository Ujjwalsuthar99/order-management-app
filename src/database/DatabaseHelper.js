import SQLite from 'react-native-sqlite-storage';

class DatabaseHelper {
  constructor() {
    this.db = null;
  }

  // Initialize database
  async initDatabase() {
    try {
      this.db = await SQLite.openDatabase({
        name: 'OrderMaster.db',
        location: 'default',
      });
      await this.createTables();
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  // Create tables
  async createTables() {
    const createCustomersTable = `
      CREATE TABLE IF NOT EXISTS customers_master(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createProductsTable = `
      CREATE TABLE IF NOT EXISTS products_master(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        dn_no TEXT NOT NULL UNIQUE,
        color TEXT NOT NULL,
        s INTEGER DEFAULT 0,
        m INTEGER DEFAULT 0,
        l INTEGER DEFAULT 0,
        xl INTEGER DEFAULT 0,
        xxl INTEGER DEFAULT 0,
        xxxl INTEGER DEFAULT 0,
        total_qty INTEGER NOT NULL,
        amount REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createOrdersTable = `
      CREATE TABLE IF NOT EXISTS orders(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers_master (id)
      )
    `;

    const createOrderItemsTable = `
      CREATE TABLE IF NOT EXISTS orders_items(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        dn_no TEXT NOT NULL,
        color TEXT NOT NULL,
        s INTEGER DEFAULT 0,
        m INTEGER DEFAULT 0,
        l INTEGER DEFAULT 0,
        xl INTEGER DEFAULT 0,
        xxl INTEGER DEFAULT 0,
        xxxl INTEGER DEFAULT 0,
        total_qty INTEGER NOT NULL,
        amount REAL NOT NULL,
        transport_name TEXT NULL,
        FOREIGN KEY (order_id) REFERENCES orders (id)
      )
    `;

    await this.executeQuery(createCustomersTable);
    await this.executeQuery(createProductsTable);
    await this.executeQuery(createOrdersTable);
    await this.executeQuery(createOrderItemsTable);
    // ensure columns (migrations) for backward compatibility
    await this.ensureTableColumns('products_master', [
      { name: 's', type: 'INTEGER', default: 0 },
      { name: 'm', type: 'INTEGER', default: 0 },
      { name: 'l', type: 'INTEGER', default: 0 },
      { name: 'xl', type: 'INTEGER', default: 0 },
      { name: 'xxl', type: 'INTEGER', default: 0 },
      { name: 'xxxl', type: 'INTEGER', default: 0 },
      { name: 'total_qty', type: 'INTEGER', default: 0 },
      { name: 'amount', type: 'REAL', default: 0 }
    ]);

    await this.ensureTableColumns('orders', [
      { name: 's', type: 'INTEGER', default: 0 },
      { name: 'm', type: 'INTEGER', default: 0 },
      { name: 'l', type: 'INTEGER', default: 0 },
      { name: 'xl', type: 'INTEGER', default: 0 },
      { name: 'xxl', type: 'INTEGER', default: 0 },
      { name: 'xxxl', type: 'INTEGER', default: 0 },
      { name: 'total_qty', type: 'INTEGER', default: 0 },
      { name: 'amount', type: 'REAL', default: 0 },
      { name: 'transport_name', type: 'TEXT', default: null }
    ]);
  }

  // helper to add missing columns (safe on existing DB)
  async ensureTableColumns(tableName, columns = []) {
    try {
      console.log(`Checking columns for ${tableName}`);
      const res = await this.executeQuery(`PRAGMA table_info(${tableName})`);
      const existing = new Set();
      for (let i = 0; i < (res.rows?.length || 0); i++) {
        existing.add(res.rows.item(i).name);
      }

      for (const col of columns) {
        if (!existing.has(col.name)) {
          const defaultClause = col.default !== undefined ? `DEFAULT ${col.default}` : '';
          const sql = `ALTER TABLE ${tableName} ADD COLUMN ${col.name} ${col.type} ${defaultClause}`;
          console.log(`Adding column ${col.name} to ${tableName}: ${sql}`);
          await this.executeQuery(sql);
        }
      }
    } catch (err) {
      console.error(`ensureTableColumns error (${tableName}):`, err);
      // do not throw — should not block app startup
    }
  }

  // Execute SQL query
   executeQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        return reject(new Error('Database not initialized'));
      }

      // transaction(fn, errorCallback, successCallback)
      this.db.transaction(
        (tx) => {
          tx.executeSql(
            sql,
            params,
            (_tx, results) => resolve(results),
            (_tx, error) => {

              // Normalize error object with useful context
              const err = new Error(error?.message || 'SQL execution error');
              err.code = error?.code;
              err.sql = sql;
              err.params = params;
              // reject promise so caller can catch and log / rethrow
              reject(err);
              return false; // stop further handling in sqlite transaction
            }
          );
        },
        (transactionError) => {
          // Transaction-level error
          const err = new Error(transactionError?.message || 'Transaction error');
          err.code = transactionError?.code;
          reject(err);
        }
        // optional success callback omitted
      );
    });
  }

  // Customer operations
  async insertCustomer(customer) {
    const sql = `
      INSERT INTO customers_master (name, phone, address)
      VALUES (?, ?, ?)
    `;
    const params = [customer.name, customer.phone, customer.address];
    return await this.executeQuery(sql, params);
  }

  async getAllCustomers() {
    const sql = 'SELECT * FROM customers_master ORDER BY name ASC';
    return await this.executeQuery(sql);
  }

  async getCustomerById(id) {
    const sql = 'SELECT * FROM customers_master WHERE id = ?';
    const result = await this.executeQuery(sql, [id]);
    return result.rows.length > 0 ? result.rows.item(0) : null;
  }

  async updateCustomer(customer) {
    const sql = `
      UPDATE customers_master
      SET name = ?, phone = ?, address = ?
      WHERE id = ?
    `;
    const params = [customer.name, customer.phone, customer.address, customer.id];
    return await this.executeQuery(sql, params);
  }

  async getCustomerByName(name) {
    const sql = 'SELECT * FROM customers_master WHERE name = ?';
    const result = await this.executeQuery(sql, [name]);
    return result.rows.length > 0 ? result.rows.item(0) : null;
  }

  async deleteCustomer(id) {
    const sql = 'DELETE FROM customers_master WHERE id = ?';
    return await this.executeQuery(sql, [id]);
  }

  // Product operations
  async insertProduct(product) {
    try {
      const sql = `
        INSERT INTO products_master (dn_no, color, s, m, l, xl, xxl, xxxl, total_qty, amount)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const s = parseInt(product.s ?? product?.s ?? 0, 10) || 0;
      const m = parseInt(product.m ?? product?.m ?? 0, 10) || 0;
      const l = parseInt(product.l ?? product?.l ?? 0, 10) || 0;
      const xl = parseInt(product.xl ?? product?.xl ?? 0, 10) || 0;
      const xxl = parseInt(product.xxl ?? product?.xxl ?? 0, 10) || 0;
      const xxxl = parseInt(product.xxxl ?? product?.xxxl ?? 0, 10) || 0;


      const total_qty = product.total_qty != null
        ? parseInt(product.total_qty, 10)
        : (s + m + l + xl + xxl + xxxl);

      const params = [
        product.dn_no,
        product.color,
        s, m, l, xl, xxl, xxxl,
        total_qty,
        product.amount
      ];
      const result = await this.executeQuery(sql, params);
      return result;
    } catch (error) {
      console.error('Database insertProduct error:', error);
      // normalize and rethrow so caller gets an object/string
      throw error instanceof Error ? error : new Error(JSON.stringify(error));
    }
  }

  async getAllProducts() {
    const sql = 'SELECT * FROM products_master ORDER BY dn_no ASC';
    return await this.executeQuery(sql);
  }

  async getProductByDnNo(dnNo) {
    const sql = 'SELECT * FROM products_master WHERE dn_no = ?';
    const result = await this.executeQuery(sql, [dnNo]);
    return result.rows.length > 0 ? result.rows.item(0) : null;
  }

  async updateProductQty(dnNo, newQty, newSizes) {
    const sql = 'UPDATE products_master SET total_qty = ?, s = ?, m = ?, l = ?, xl = ?, xxl = ?, xxxl = ? WHERE dn_no = ?';
    return await this.executeQuery(sql, [newQty, newSizes.s, newSizes.m, newSizes.l, newSizes.xl, newSizes.xxl, newSizes.xxxl, dnNo]);
  }


  async deleteProduct(id) {
    const sql = 'DELETE FROM products_master WHERE id = ?';
    return await this.executeQuery(sql, [id]);
  }

  // Order operations
  async insertOrder(order) {
    const sql = `
      INSERT INTO orders (customer_id)
      VALUES (?)
    `;
    const params = [order.customer_id];
    return await this.executeQuery(sql, params);
  }

  async insertOrderItem(orderItem) {
    const sql = `
      INSERT INTO orders_items (order_id, dn_no, color, s, m, l, xl, xxl, xxxl, total_qty, amount, transport_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const s = parseInt(orderItem.s ?? orderItem?.s ?? 0, 10) || 0;
    const m = parseInt(orderItem.m ?? orderItem?.m ?? 0, 10) || 0;
    const l = parseInt(orderItem.l ?? orderItem?.l ?? 0, 10) || 0;
    const xl = parseInt(orderItem.xl ?? orderItem?.xl ?? 0, 10) || 0;
    const xxl = parseInt(orderItem.xxl ?? orderItem?.xxl ?? 0, 10) || 0;
    const xxxl = parseInt(orderItem.xxxl ?? orderItem?.xxxl ?? 0, 10) || 0;

    const total_qty = orderItem.qty != null
      ? parseInt(orderItem.qty, 10)
      : (s + m + l + xl + xxl + xxxl);

    const params = [
      orderItem.order_id,
      orderItem.dn_no,
      orderItem.color,
      s, m, l, xl, xxl, xxxl,
      total_qty,
      orderItem.amount,
      orderItem.transport_name
    ];
    return await this.executeQuery(sql, params);
  }

  async updateOrderItemsById(id, color, totalQty, currSizes) {
    const sql = `UPDATE orders_items
      SET color = ?, s = ?, m = ?, l = ?, xl = ?, xxl = ?, xxxl = ?, total_qty = ?
      WHERE id = ?
    `;
    const params = [color, totalQty, currSizes.s, currSizes.m, currSizes.l, currSizes.xl, currSizes.xxl, currSizes.xxxl, id];
    return await this.executeQuery(sql, params);
  }

  async getOrderById(id) {
    const sql = 'SELECT * FROM orders WHERE id = ?';
    const result = await this.executeQuery(sql, [id]);
    return result.rows.length > 0 ? result.rows.item(0) : null;
  }

  async getOrderItemsByOrderId(id) {
    const sql = 'SELECT * FROM orders_items WHERE order_id = ?';
    const result = await this.executeQuery(sql, [id]);
    const items = [];
    for (let i = 0; i < result.rows.length; i++) {
      items.push(result.rows.item(i));
    }
    return items;
  }
  async getAllOrders() {
    const sql = `
      SELECT o.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address 
      FROM orders o 
      JOIN customers_master c ON o.customer_id = c.id 
      ORDER BY o.order_date DESC
    `;
    return await this.executeQuery(sql);
  }

  // async getAllOrders() {
  //   const sql = `
  //     SELECT oi.*, o.order_date, c.name as customer_name, c.phone as customer_phone, c.address as customer_address 
  //     FROM orders o 
  //     JOIN customers_master c ON o.customer_id = c.id 
  //     JOIN orders_items oi ON o.id = oi.order_id
  //     ORDER BY o.order_date DESC
  //   `;
  //   return await this.executeQuery(sql);
  // }

  // async getOrdersByFilter({customerName, dnNo, startDate, endDate}) {
  //   let sql = `
  //     SELECT o.*, c.name as customer_name 
  //     FROM orders o 
  //     JOIN customers_master c ON o.customer_id = c.id
  //   `;
  //   const params = [];
  //   const conditions = [];

  //   if (customerName && customerName.trim()) {
  //     conditions.push('c.name LIKE ?');
  //     params.push(`%${customerName.trim()}%`);
  //   }

  //   if (dnNo && dnNo.trim()) {
  //     conditions.push('o.dn_no LIKE ?');
  //     params.push(`%${dnNo.trim()}%`);
  //   }

  //   if (startDate) {
  //     conditions.push('DATE(o.order_date) >= DATE(?)');
  //     params.push(startDate.toISOString());
  //   }

  //   if (endDate) {
  //     conditions.push('DATE(o.order_date) <= DATE(?)');
  //     params.push(endDate.toISOString());
  //   }

  //   if (conditions.length > 0) {
  //     sql += ' WHERE ' + conditions.join(' AND ');
  //   }

  //   sql += ' ORDER BY o.order_date DESC';
  //   return await this.executeQuery(sql, params);
  // }
}

export default new DatabaseHelper();
