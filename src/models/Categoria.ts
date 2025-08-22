import { AbstractModel } from './AbstractModel';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../app';

export class Categoria extends AbstractModel {
  
  
  async load(idOuSlug: number | string): Promise<this | null> {
    const categoria = await this.prisma.categoria.findFirst({
      where: typeof idOuSlug === 'number'
        ? { id: idOuSlug }
        : { slug: idOuSlug },
      include: {
        posts: {
          where: { publicado: true }, 
          include: {
            autor: true,
            categoria: true,
            tags: { include: { tag: true } }
          }
        }
      }
    });
  
    if (!categoria) return null;
  
    this.dados = {
      ...categoria,
      posts: categoria.posts || []
    };
  
    return this;
  }
  

  
  
  async save(): Promise<this> {
    try {
      this.validarCamposObrigatorios(['nome']);
      
      if (!this.dados.slug) {
        this.dados.slug = await this.gerarSlugUnico(this.dados.nome);
      }
      
      if (this.existe()) {
        
        const categoriaAtualizada = await this.prisma.categoria.update({
          where: { id: this.dados.id },
          data: {
            nome: this.dados.nome,
            descricao: this.dados.descricao,
            slug: this.dados.slug
          }
        });
        
        this.dados = categoriaAtualizada;
      } else {
        
        const novaCategoria = await this.prisma.categoria.create({
          data: {
            nome: this.dados.nome,
            descricao: this.dados.descricao,
            slug: this.dados.slug
          }
        });
        
        this.dados = novaCategoria;
      }
      
      return this;
    } catch (error) {
      console.error('Erro ao salvar categoria:', error);
      throw error;
    }
  }
  
  
  async delete(): Promise<boolean> {
    try {
      if (!this.existe()) {
        return false;
      }
      
      
      const postsAssociados = await this.prisma.post.count({
        where: { categoriaId: this.dados.id }
      });
      
      if (postsAssociados > 0) {
        throw new Error('Não é possível excluir categoria com posts associados');
      }
      
      await this.prisma.categoria.delete({
        where: { id: this.dados.id }
      });
      
      this.dados = {};
      return true;
    } catch (error) {
      console.error('Erro ao excluir categoria:', error);
      throw error;
    }
  }
  
  
  static async listarTodas(): Promise<any[]> {
    try {
      const categorias = await prisma.categoria.findMany({
        include: {
          _count: {
            select: {
              posts: {
                where: { publicado: true }
              }
            }
          }
        },
        orderBy: { nome: 'asc' }
      });
      
      return categorias.map(categoria => ({
        ...categoria,
        totalPosts: categoria._count.posts
      }));
    } catch (error) {
      console.error('Erro ao listar categorias:', error);
      return [];
    }
  }
  
  
  async obterComPosts(filtros: {
    limite?: number;
    pagina?: number;
    publicados?: boolean;
  } = {}): Promise<{ categoria: any, posts: any[], total: number }> {
    try {
      const {
        limite = 10,
        pagina = 1,
        publicados = true
      } = filtros;
      
      const skip = (pagina - 1) * limite;
      
      const where: any = { categoriaId: this.dados.id };
      if (publicados !== undefined) {
        where.publicado = publicados;
      }
      
      const [posts, total] = await Promise.all([
        this.prisma.post.findMany({
          where,
          include: {
            autor: true,
            categoria: true,
            tags: {
              include: {
                tag: true
              }
            }
          },
          orderBy: { criadoEm: 'desc' },
          skip,
          take: limite
        }),
        this.prisma.post.count({ where })
      ]);
      
      return {
        categoria: this.dados,
        posts: posts.map(post => ({
          ...post,
          tags: post.tags.map(pt => pt.tag)
        })),
        total
      };
    } catch (error) {
      console.error('Erro ao obter categoria com posts:', error);
      return {
        categoria: this.dados,
        posts: [],
        total: 0
      };
    }
  }
  
  
  private async gerarSlugUnico(nome: string): Promise<string> {
    let slug = this.gerarSlug(nome);
    let contador = 1;
    let slugFinal = slug;
    
    while (true) {
      const categoriaExistente = await this.prisma.categoria.findUnique({
        where: { slug: slugFinal }
      });
      
      if (!categoriaExistente) {
        break;
      }
      
      slugFinal = `${slug}-${contador}`;
      contador++;
    }
    
    return slugFinal;
  }
}