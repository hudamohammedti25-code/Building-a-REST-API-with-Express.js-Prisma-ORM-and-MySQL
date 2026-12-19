import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema } from '../validators/auth.schema.js';

const router = Router();

router.post('/login', validate(loginSchema), auth.login);

export default router;
