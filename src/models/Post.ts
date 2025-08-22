import { AbstractModel } from './AbstractModel';
import { prisma } from '../app';

export class Post extends AbstractModel {
  
  
  async load(idOuSlug: number | string): Promise<this | null> {
    try {
      const post = await this.prisma.post.findFirst({
        where: typeof idOuSlug === 'number' 
          ? { id: idOuSlug }
          : { slug: idOuSlug },
        include: {
          autor: true,
          categoria: true,
          tags: {
            include: {
              tag: true
            }
          }
        }
      });
      
      if (post) {
        this.dados = {
          ...post,
          tags: post.tags.map(pt => pt.tag)
        };
        return this;
      }
      
      return null;
    } catch (error) {
      console.error('Erro ao carregar post:', error);
      return null;
    }
  }
  
  
  async save(): Promise<this> {
    try {
      this.validarCamposObrigatorios(['titulo', 'conteudo', 'autorId', 'categoriaId']);
      
      if (!this.dados.slug) {
        this.dados.slug = await this.gerarSlugUnico(this.dados.titulo);
      }
      
      if (this.existe()) {
        
        const postAtualizado = await this.prisma.post.update({
          where: { id: this.dados.id },
          data: {
            titulo: this.dados.titulo,
            conteudo: this.dados.conteudo,
            resumo: this.dados.resumo,
            slug: this.dados.slug,
            publicado: this.dados.publicado || false,
            autorId: this.dados.autorId,
            categoriaId: this.dados.categoriaId
          },
          include: {
            autor: true,
            categoria: true,
            tags: {
              include: {
                tag: true
              }
            }
          }
        });
        
        this.dados = {
          ...postAtualizado,
          tags: postAtualizado.tags.map(pt => pt.tag)
        };
      } else {
        
        const novoPost = await this.prisma.post.create({
          data: {
            titulo: this.dados.titulo,
            conteudo: this.dados.conteudo,
            resumo: this.dados.resumo,
            slug: this.dados.slug,
            publicado: this.dados.publicado || false,
            autorId: this.dados.autorId,
            categoriaId: this.dados.categoriaId
          },
          include: {
            autor: true,
            categoria: true,
            tags: {
              include: {
                tag: true
              }
            }
          }
        });
        
        this.dados = {
          ...novoPost,
          tags: novoPost.tags.map(pt => pt.tag)
        };
      }
      
      
      if (this.dados.tagIds && Array.isArray(this.dados.tagIds)) {
        await this.atualizarTags(this.dados.tagIds);
      }
      
      return this;
    } catch (error) {
      console.error('Erro ao salvar post:', error);
      throw error;
    }
  }
  
  
  async delete(): Promise<boolean> {
    try {
      if (!this.existe()) {
        return false;
      }
      
      await this.prisma.post.delete({
        where: { id: this.dados.id }
      });
      
      this.dados = {};
      return true;
    } catch (error) {
      console.error('Erro ao excluir post:', error);
      return false;
    }
  }
  
  
  static async listar(filtros: {
    limite?: number;
    pagina?: number;
    categoriaId?: number;
    tagId?: number;
    publicados?: boolean;
    busca?: string;
  } = {}): Promise<{ posts: any[], total: number }> {
    const {
      limite = 10,
      pagina = 1,
      categoriaId,
      tagId,
      publicados = true,
      busca
    } = filtros;
    
    const skip = (pagina - 1) * limite;
    
    const where: any = {};
    
    if (publicados !== undefined) {
      where.publicado = publicados;
    }
    
    if (categoriaId) {
      where.categoriaId = categoriaId;
    }
    
    if (tagId) {
      where.tags = {
        some: {
          tagId: tagId
        }
      };
    }
    
    if (busca) {
      where.OR = [
        { titulo: { contains: busca } },
        { conteudo: { contains: busca } },
        { resumo: { contains: busca } }
      ];
    }
    
    try {
      const [posts, total] = await Promise.all([
        prisma.post.findMany({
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
        prisma.post.count({ where })
      ]);
      
      return {
        posts: posts.map(post => ({
          ...post,
          tags: post.tags.map(pt => pt.tag)
        })),
        total
      };
    } catch (error) {
      console.error('Erro ao listar posts:', error);
      return { posts: [], total: 0 };
    }
  }
  
  
  private async gerarSlugUnico(titulo: string): Promise<string> {
    let slug = this.gerarSlug(titulo);
    let contador = 1;
    let slugFinal = slug;
    
    while (true) {
      const postExistente = await this.prisma.post.findUnique({
        where: { slug: slugFinal }
      });
      
      if (!postExistente) {
        break;
      }
      
      slugFinal = `${slug}-${contador}`;
      contador++;
    }
    
    return slugFinal;
  }
  
  
  private async atualizarTags(tagIds: number[]): Promise<void> {
    try {
      
      await this.prisma.postTag.deleteMany({
        where: { postId: this.dados.id }
      });
      
      
      if (tagIds.length > 0) {
        await this.prisma.postTag.createMany({
          data: tagIds.map(tagId => ({
            postId: this.dados.id,
            tagId
          }))
        });
      }
      
      
      const tagsAtualizadas = await this.prisma.postTag.findMany({
        where: { postId: this.dados.id },
        include: { tag: true }
      });
      
      this.dados.tags = tagsAtualizadas.map(pt => pt.tag);
    } catch (error) {
      console.error('Erro ao atualizar tags do post:', error);
    }
  }
}