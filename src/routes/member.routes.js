import { Router } from 'express';
import * as members from '../controllers/member.controller.js';
import { validate } from '../middlewares/validate.js';
import { createMemberSchema, updateMemberSchema } from '../validators/member.schema.js';

const router = Router();

router.get('/', members.index);
router.get('/:id', members.show);
router.post('/', validate(createMemberSchema), members.store);
router.put('/:id', validate(createMemberSchema), members.update);
router.patch('/:id', validate(updateMemberSchema), members.update);
router.delete('/:id', members.destroy);

export default router;