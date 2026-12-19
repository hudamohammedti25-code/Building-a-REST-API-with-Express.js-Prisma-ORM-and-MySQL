import { Router } from 'express';
import * as loans from '../controllers/loan.controller.js';
import { validate, validateIdParam } from '../middlewares/validate.js';
import { authenticate, selfOrLibrarian } from '../middlewares/auth.js';
import { createLoanSchema } from '../validators/loan.schema.js';

const router = Router();
router.param('id', validateIdParam);
router.use(authenticate); // every loan route needs a logged-in member

router.get('/', loans.index);
router.get('/:id', loans.show);
router.post('/', validate(createLoanSchema), selfOrLibrarian, loans.store);
router.put('/:id/return', loans.giveBack);

export default router;
