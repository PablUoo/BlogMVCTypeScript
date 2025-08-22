import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { PrismaClient } from '@prisma/client';


import indexRoutes from './routes/indexRoutes';
import postRoutes from './routes/postRoutes';
import categoriaRoutes from './routes/categoriaRoutes';
import tagRoutes from './routes/tagRoutes';


export const prisma = new PrismaClient();

class App {
  public app: Application;
  
  constructor() {
    this.app = express();
    this.configurarMiddlewares();
    this.configurarTemplates();
    this.configurarRotas();
    this.iniciarServidor();
  }
  
  private configurarMiddlewares(): void {
    
    this.app.use(helmet({
      contentSecurityPolicy: false, 
    }));
    this.app.use(cors());
    
    
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    
    
    this.app.use(express.static(path.join(__dirname, '../public')));
  }
  
  private configurarTemplates(): void {
    
    this.app.set('views', path.join(__dirname, 'views'));
    this.app.set('view engine', 'twig');
    
    
    this.app.set('twig options', {
      allowAsync: true,
      strict_variables: false
    });
  }
  
  private configurarRotas(): void {
    
    this.app.use('/', indexRoutes);
    this.app.use('/posts', postRoutes);
    this.app.use('/categorias', categoriaRoutes);
    this.app.use('/tags', tagRoutes);
    
    
    this.app.use('*', (req, res) => {
      res.status(404).render('404', {
        titulo: 'Página não encontrada',
        mensagem: 'A página que você procura não foi encontrada.'
      });
    });
  }
  
  private async iniciarServidor(): Promise<void> {
    const PORT = process.env.PORT || 3000;
    
    try {
      
      await prisma.$connect();
      console.log('Conexão com banco de dados estabelecida');
      
      this.app.listen(PORT, () => {
        console.log(`Servidor rodando na porta ${PORT}`);
        console.log(`Acesse: http://localhost:${PORT}`);
      });
    } catch (error) {
      console.error('Erro ao conectar com o banco de dados:', error);
      process.exit(1);
    }
  }
}


process.on('SIGINT', async () => {
  console.log('\nEncerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nEncerrando servidor...');
  await prisma.$disconnect();
  process.exit(0);
});

new App();