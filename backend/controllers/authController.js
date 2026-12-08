const jwt = require("jsonwebtoken");
const Customer = require("../models/Customer");

const toSafeUser = (customer) => ({
  id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  role: customer.role,
});

const register = async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (!name || !email || !password || !phone) {
    return res.status(400).json({
      success: false,
      message: "name, email, password, and phone are required",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await Customer.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    return res.status(409).json({
      success: false,
      message: "Email is already registered",
    });
  }

  const customer = await Customer.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    phone: String(phone).trim(),
    role: "customer",
  });

  return res.status(201).json({
    success: true,
    data: {
      user: toSafeUser(customer),
    },
  });
};

const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const customer = await Customer.findOne({ email: normalizedEmail }).select(
    "+password"
  );

  if (!customer || !(await customer.comparePassword(String(password)))) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    secret,
    { expiresIn: "1h" }
  );

  return res.status(200).json({
    success: true,
    data: {
      token,
      user: toSafeUser(customer),
    },
  });
};

module.exports = {
  register,
  login,
};
