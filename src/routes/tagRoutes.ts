import { Router, Request, Response } from 'express';
import { TagController } from '../controllers/TagController';
import { TagCreateController } from '../controllers/FormControllers';
import { Tag } from '../models/Tag';

const router = Router();


router.get('/', async (req: Request, res: Response) => {
  try {
    const tags = await Tag.listarTodas();
    
    res.render('tags/index', {
      titulo: 'Todas as Tags',
      tags,
      semResultados: tags.length === 0
    });
  } catch (error) {
    console.error('Erro ao listar tags:', error);
    res.status(500).render('erro', {
      titulo: 'Erro',
      mensagem: 'Erro ao carregar tags',
      status: 500
    });
  }
});


router.get('/nova', async (req: Request, res: Response) => {
  const controller = new TagCreateController(req, res);
  await controller.execute();
});


router.post('/nova', async (req: Request, res: Response) => {
  const controller = new TagCreateController(req, res);
  await controller.execute();
});


router.post('/:id/excluir', async (req: Request, res: Response) => {
  const controller = new TagController(req, res);
  req.method = 'DELETE'; 
  await controller.execute();
});


router.get('/:slug', async (req: Request, res: Response) => {
  const controller = new TagController(req, res);
  await controller.execute();
});


router.post('/', async (req: Request, res: Response) => {
  const controller = new TagController(req, res);
  await controller.execute();
});

router.put('/:id', async (req: Request, res: Response) => {
  const controller = new TagController(req, res);
  await controller.execute();
});

router.delete('/:id', async (req: Request, res: Response) => {
  const controller = new TagController(req, res);
  await controller.execute();
});

export default router;