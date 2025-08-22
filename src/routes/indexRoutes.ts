import { Router, Request, Response } from 'express';
import { IndexController } from '../controllers/IndexController';

const router = Router();


router.get('/', async (req: Request, res: Response) => {
  const controller = new IndexController(req, res);
  await controller.execute();
});


router.get('/buscar', async (req: Request, res: Response) => {
  const controller = new IndexController(req, res);
  await controller.execute();
});

export default router;