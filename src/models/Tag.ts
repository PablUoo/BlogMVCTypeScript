import { AbstractModel } from './AbstractModel';
import { prisma } from '../app';

export class Tag extends AbstractModel {
  
  
  async load(idOuSlug: number | string): Promise<this | null> {
    try {
      const tag = await this.prisma.tag.findFirst({
        where: typeof idOuSlug === 'number'
          ? { id: idOuSlug }
          : { slug: idOuSlug },
        include: {
          posts: {
            include: {
              post: {
                include: {
                  autor: true,
                  categoria: true
                }
              }
            }
          }
        }
      });
  
      if (tag) {
        this.dados = {
          ...tag,
          
          posts: tag.posts
            .map(pt => pt.post)
            .filter(post => post.publicado)
        };
        return this;
      }
  
      return null;
    } catch (error) {
      console.error('Erro ao carregar tag:', error);
      return null;
    }
  }
  
  
  
  async save(): Promise<this> {
    try {
      this.validarCamposObrigatorios(['nome']);
      
      if (!this.dados.slug) {
        this.dados.slug = await this.gerarSlugUnico(this.dados.nome);
      }
      
      if (!this.dados.cor) {
        this.dados.cor = this.gerarCorAleatoria();
      }
      
      if (this.existe()) {
        
        const tagAtualizada = await this.prisma.tag.update({
          where: { id: this.dados.id },
          data: {
            nome: this.dados.nome,
            slug: this.dados.slug,
            cor: this.dados.cor
          }
        });
        
        this.dados = tagAtualizada;
      } else {
        
        const novaTag = await this.prisma.tag.create({
          data: {
            nome: this.dados.nome,
            slug: this.dados.slug,
            cor: this.dados.cor
          }
        });
        
        this.dados = novaTag;
      }
      
      return this;
    } catch (error) {
      console.error('Erro ao salvar tag:', error);
      throw error;
    }
  }
  
  
  async delete(): Promise<boolean> {
    try {
      if (!this.existe()) {
        return false;
      }
      
      await this.prisma.tag.delete({
        where: { id: this.dados.id }
      });
      
      this.dados = {};
      return true;
    } catch (error) {
      console.error('Erro ao excluir tag:', error);
      return false;
    }
  }
  
  
  static async listarTodas(): Promise<any[]> {
    try {
      const tags = await prisma.tag.findMany({
        include: {
          _count: {
            select: {
              posts: {
                where: {
                  post: { publicado: true }
                }
              }
            }
          }
        },
        orderBy: { nome: 'asc' }
      });
      
      return tags.map(tag => ({
        ...tag,
        totalPosts: tag._count.posts
      }));
    } catch (error) {
      console.error('Erro ao listar tags:', error);
      return [];
    }
  }
  
  
  async obterComPosts(filtros: {
    limite?: number;
    pagina?: number;
    publicados?: boolean;
  } = {}): Promise<{ tag: any, posts: any[], total: number }> {
    try {
      const {
        limite = 10,
        pagina = 1,
        publicados = true
      } = filtros;
      
      const skip = (pagina - 1) * limite;
      
      const where: any = {
        tags: {
          some: {
            tagId: this.dados.id
          }
        }
      };
      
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
        tag: this.dados,
        posts: posts.map(post => ({
          ...post,
          tags: post.tags.map(pt => pt.tag)
        })),
        total
      };
    } catch (error) {
      console.error('Erro ao obter tag com posts:', error);
      return {
        tag: this.dados,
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
      const tagExistente = await this.prisma.tag.findUnique({
        where: { slug: slugFinal }
      });
      
      if (!tagExistente) {
        break;
      }
      
      slugFinal = `${slug}-${contador}`;
      contador++;
    }
    
    return slugFinal;
  }
  
  
  private gerarCorAleatoria(): string {
    const cores = [
      '#007bff', '#6f42c1', '#e83e8c', '#dc3545',
      '#fd7e14', '#ffc107', '#28a745', '#20c997',
      '#17a2b8', '#6c757d', '#343a40', '#f8f9fa'
    ];
    
    return cores[Math.floor(Math.random() * cores.length)];
  }
}