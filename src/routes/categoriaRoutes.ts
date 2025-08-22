import { Router, Request, Response } from 'express';
import { CategoriaController } from '../controllers/CategoriaController';
import { CategoryCreateController } from '../controllers/FormControllers';
import { Categoria } from '../models/Categoria';

const router = Router();


router.get('/', async (req: Request, res: Response) => {
  try {
    const categorias = await Categoria.listarTodas();
    
    res.render('categorias/index', {
      titulo: 'Todas as Categorias',
      categorias,
      semResultados: categorias.length === 0
    });
  } catch (error) {
    console.error('Erro ao listar categorias:', error);
    res.status(500).render('erro', {
      titulo: 'Erro',
      mensagem: 'Erro ao carregar categorias',
      status: 500
    });
  }
});


router.get('/nova', async (req: Request, res: Response) => {
  const controller = new CategoryCreateController(req, res);
  await controller.execute();
});


router.post('/nova', async (req: Request, res: Response) => {
  const controller = new CategoryCreateController(req, res);
  await controller.execute();
});


router.post('/:id/excluir', async (req: Request, res: Response) => {
  const controller = new CategoriaController(req, res);
  req.method = 'DELETE'; 
  await controller.execute();
});


router.get('/:slug', async (req: Request, res: Response) => {
  const controller = new CategoriaController(req, res);
  await controller.execute();
});


router.post('/', async (req: Request, res: Response) => {
  const controller = new CategoriaController(req, res);
  await controller.execute();
});

router.put('/:id', async (req: Request, res: Response) => {
  const controller = new CategoriaController(req, res);
  await controller.execute();
});

router.delete('/:id', async (req: Request, res: Response) => {
  const controller = new CategoriaController(req, res);
  await controller.execute();
});

export default router;