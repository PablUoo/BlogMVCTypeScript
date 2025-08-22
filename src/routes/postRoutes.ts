import { Router, Request, Response } from 'express';
import { PostsController } from '../controllers/PostsController';
import { PostController } from '../controllers/PostController';
import { PostCreateController, PostEditController } from '../controllers/FormControllers';

const router = Router();


router.get('/', async (req: Request, res: Response) => {
  const controller = new PostsController(req, res);
  await controller.execute();
});


router.get('/novo', async (req: Request, res: Response) => {
  const controller = new PostCreateController(req, res);
  await controller.execute();
});


router.post('/novo', async (req: Request, res: Response) => {
  const controller = new PostCreateController(req, res);
  await controller.execute();
});


router.get('/:slug/editar', async (req: Request, res: Response) => {
  const controller = new PostEditController(req, res);
  await controller.execute();
});


router.post('/:slug/editar', async (req: Request, res: Response) => {
  const controller = new PostEditController(req, res);
  await controller.execute();
});


router.post('/:id/excluir', async (req: Request, res: Response) => {
  const controller = new PostsController(req, res);
  req.method = 'DELETE'; 
  await controller.execute();
});


router.get('/:slug', async (req: Request, res: Response) => {
  const controller = new PostController(req, res);
  await controller.execute();
});


router.post('/', async (req: Request, res: Response) => {
  const controller = new PostsController(req, res);
  await controller.execute();
});

router.put('/:id', async (req: Request, res: Response) => {
  const controller = new PostsController(req, res);
  await controller.execute();
});

router.delete('/:id', async (req: Request, res: Response) => {
  const controller = new PostsController(req, res);
  await controller.execute();
});

export default router;