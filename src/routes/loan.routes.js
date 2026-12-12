import { Router } from 'express';
import * as loans from '../controllers/loan.controller.js';
import { validate } from '../middlewares/validate.js';
import { createLoanSchema } from '../validators/loan.schema.js';

const router = Router();

router.get('/', loans.index);
router.get('/:id', loans.show);
router.post('/', validate(createLoanSchema), loans.store);
router.put('/:id/return', loans.giveBack);

export default router;