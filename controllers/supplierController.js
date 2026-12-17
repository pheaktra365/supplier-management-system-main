const SupplierModel = require("../models/supplierModel");
const { sendResponse, isValidEmail } = require("../utils/helper");

const getAllSuppliers = async (req, res) => {
  try {
    const suppliers = await SupplierModel.getAll();
    return sendResponse(res, 200, true, "Suppliers retrieved successfully", suppliers);
  } catch (error) {
    return sendResponse(res, 500, false, "Supplier database error");
  }
};

const getSupplierById = async (req, res) => {
  try {
    const supplier = await SupplierModel.getById(req.params.id);
    if (!supplier) {
      return sendResponse(res, 404, false, "Supplier not found");
    }
    return sendResponse(res, 200, true, "Supplier retrieved successfully", supplier);
  } catch (error) {
    return sendResponse(res, 500, false, "Supplier database error");
  }
};

const createSupplier = async (req, res) => {
  try {
    const { supplier_name, email } = req.body;
    if (!supplier_name || supplier_name.trim() === "") {
      return sendResponse(res, 400, false, "supplier_name is required");
    }
    if (email && !isValidEmail(email)) {
      return sendResponse(res, 400, false, "Invalid email format");
    }

    const newSupplier = await SupplierModel.create(req.body);
    return sendResponse(res, 201, true, "Supplier created successfully", newSupplier);
  } catch (error) {
    if (error.code === "23505") {
      return sendResponse(res, 400, false, "Email already exists");
    }
    return sendResponse(res, 500, false, "Supplier database error");
  }
};

const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const { supplier_name, email } = req.body;

    const existing = await SupplierModel.getById(id);
    if (!existing) {
      return sendResponse(res, 404, false, "Supplier not found");
    }
    if (!supplier_name || supplier_name.trim() === "") {
      return sendResponse(res, 400, false, "supplier_name is required");
    }
    if (email && !isValidEmail(email)) {
      return sendResponse(res, 400, false, "Invalid email format");
    }

    await SupplierModel.update(id, req.body);
    const updated = await SupplierModel.getById(id);
    return sendResponse(res, 200, true, "Supplier updated successfully", updated);
  } catch (error) {
    if (error.code === "23505") {
      return sendResponse(res, 400, false, "Email already exists");
    }
    return sendResponse(res, 500, false, "Supplier database error");
  }
};

const deleteSupplier = async (req, res) => {
  try {
    const affected = await SupplierModel.delete(req.params.id);
    if (affected === 0) {
      return sendResponse(res, 404, false, "Supplier not found");
    }
    return sendResponse(res, 200, true, "Supplier deleted successfully");
  } catch (error) {
    return sendResponse(res, 500, false, "Supplier database error");
  }
};

module.exports = {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};