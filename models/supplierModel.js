const { pool } = require("../utils/connection");

const SupplierModel = {

  // READ: Get all suppliers
  getAll: async () => {
    const result = await pool.query(`
      SELECT supplier_id AS id,
             supplier_name,
             contact_person,
             email,
             phone,
             address,
             status,
             created_at
      FROM suppliers
      ORDER BY supplier_id DESC
    `);

    return result.rows;
  },

  // READ: Get supplier by ID
  getById: async (id) => {
    const result = await pool.query(`
      SELECT supplier_id AS id,
             supplier_name,
             contact_person,
             email,
             phone,
             address,
             status,
             created_at
      FROM suppliers
      WHERE supplier_id = $1
    `, [id]);

    return result.rows[0];
  },

  // CREATE: Add new supplier
  create: async (data) => {
    const {
      supplier_name,
      contact_person,
      email,
      phone,
      address,
      status
    } = data;

    const result = await pool.query(`
      INSERT INTO suppliers
      (
        supplier_name,
        contact_person,
        email,
        phone,
        address,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING supplier_id AS id,
                supplier_name,
                contact_person,
                email,
                phone,
                address,
                status,
                created_at
    `, [
      supplier_name,
      contact_person || null,
      email || null,
      phone || null,
      address || null,
      status || "Active"
    ]);

    return result.rows[0];
  },

  // UPDATE: Edit supplier
  update: async (id, data) => {
    const {
      supplier_name,
      contact_person,
      email,
      phone,
      address,
      status
    } = data;

    const result = await pool.query(`
      UPDATE suppliers
      SET supplier_name = $1,
          contact_person = $2,
          email = $3,
          phone = $4,
          address = $5,
          status = $6
      WHERE supplier_id = $7
    `, [
      supplier_name,
      contact_person || null,
      email || null,
      phone || null,
      address || null,
      status || "Active",
      id
    ]);

    return result.rowCount;
  },

  // DELETE: Remove supplier
  delete: async (id) => {
    const result = await pool.query(`
      DELETE FROM suppliers
      WHERE supplier_id = $1
    `, [id]);

    return result.rowCount;
  },
};

module.exports = SupplierModel;