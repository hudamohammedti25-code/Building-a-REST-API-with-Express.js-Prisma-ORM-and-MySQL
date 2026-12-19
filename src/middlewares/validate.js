export const validate = (schema) => (req, res, next) => {
  req.body = schema.parse(req.body ?? {}); // لو فشل يُرمى ZodError فيصل إلى معالج الأخطاء
  next();
};

// Rejects ids such as "abc" with 400 instead of passing NaN to Prisma (which gives 500)
export const validateIdParam = (req, res, next, value) => {
  if (!/^\d+$/.test(value)) return res.status(400).json({ error: 'Invalid id' });
  next();
};
