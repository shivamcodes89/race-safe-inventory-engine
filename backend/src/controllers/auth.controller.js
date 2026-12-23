const { z } = require('zod');
const {
  login: loginUser,
  registerAdmin,
  registerCustomer,
} = require('../services/auth.service');

const credentialsSchema = z
  .object({
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(8)
      .refine((password) => Buffer.byteLength(password, 'utf8') <= 72),
  })
  .strict();

function parseCredentials(body) {
  const result = credentialsSchema.safeParse(body);
  if (!result.success) {
    const error = new Error('Invalid email or password format');
    error.status = 400;
    throw error;
  }
  return result.data;
}

async function register(req, res) {
  const user = await registerCustomer(parseCredentials(req.body));
  return res.status(201).json({ user });
}

async function registerAdministrator(req, res) {
  const user = await registerAdmin(parseCredentials(req.body));
  return res.status(201).json({ user });
}

async function login(req, res) {
  const result = await loginUser(parseCredentials(req.body));
  return res.status(200).json(result);
}

function currentUser(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = { currentUser, login, register, registerAdministrator };