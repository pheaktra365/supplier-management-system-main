const { pool } = require("../utils/connection");

const SupplierModel = {
  getAll: async () => {
    const [rows] = await pool.query("SELECT * FROM suppliers ORDER BY id DESC");
    return rows;
  },

  getById: async (id) => {
    const [rows] = await pool.query("SELECT * FROM suppliers WHERE id = ?", [id]);
    return rows[0];
  },

  create: async (data) => {
    const { supplier_name, contact_person, email, phone, address, status } = data;
    const [result] = await pool.query(
      `INSERT INTO suppliers (supplier_name, contact_person, email, phone, address, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [supplier_name, contact_person || null, email || null, phone || null, address || null, status || "Active"]
    );
    return { id: result.insertId, ...data };
  },

  update: async (id, data) => {
    const { supplier_name, contact_person, email, phone, address, status } = data;
    const [result] = await pool.query(
      `UPDATE suppliers
       SET supplier_name = ?, contact_person = ?, email = ?, phone = ?, address = ?, status = ?
       WHERE id = ?`,
      [supplier_name, contact_person || null, email || null, phone || null, address || null, status || "Active", id]
    );
    return result.affectedRows;
  },

  delete: async (id) => {
    const [result] = await pool.query("DELETE FROM suppliers WHERE id = ?", [id]);
    return result.affectedRows;
  },
};

module.exports = SupplierModel;