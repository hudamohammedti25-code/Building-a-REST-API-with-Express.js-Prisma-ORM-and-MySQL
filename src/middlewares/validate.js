export const validate = (schema) => (req, res, next) => {
  req.body = schema.parse(req.body); // لو فشل يُرمى ZodError فيصل إلى معالج الأخطاء
  next();
};