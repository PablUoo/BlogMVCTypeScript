import { AbstractModel } from './AbstractModel';
import bcrypt from 'bcryptjs';
import { prisma } from '../app';

export class Autor extends AbstractModel {
  
  
  async load(idOuEmail: number | string): Promise<this | null> {
    try {
      const autor = await this.prisma.autor.findFirst({
        where: typeof idOuEmail === 'number'
          ? { id: idOuEmail }
          : { email: idOuEmail },
        include: {
          posts: {
            where: { publicado: true },
            include: {
              categoria: true,
              tags: {
                include: {
                  tag: true
                }
              }
            },
            orderBy: { criadoEm: 'desc' }
          }
        }
      });
      
      if (autor) {
        this.dados = {
          ...autor,
          posts: autor.posts.map(post => ({
            ...post,
            tags: post.tags.map(pt => pt.tag)
          }))
        };
        return this;
      }
      
      return null;
    } catch (error) {
      console.error('Erro ao carregar autor:', error);
      return null;
    }
  }
  
  
  async save(): Promise<this> {
    try {
      this.validarCamposObrigatorios(['nome', 'email']);
      
      
      if (!this.existe()) {
        const autorExistente = await this.prisma.autor.findUnique({
          where: { email: this.dados.email }
        });
        
        if (autorExistente) {
          throw new Error('E-mail já está sendo usado por outro autor');
        }
      }
      
      if (this.existe()) {
        
        const dadosAtualizacao: any = {
          nome: this.dados.nome,
          email: this.dados.email,
          bio: this.dados.bio,
          avatar: this.dados.avatar,
          ativo: this.dados.ativo
        };
        
        
        if (this.dados.senha) {
          dadosAtualizacao.senha = await this.criptografarSenha(this.dados.senha);
        }
        
        const autorAtualizado = await this.prisma.autor.update({
          where: { id: this.dados.id },
          data: dadosAtualizacao
        });
        
        this.dados = autorAtualizado;
      } else {
        
        if (!this.dados.senha) {
          throw new Error('Senha é obrigatória para criar novo autor');
        }
        
        const senhaCriptografada = await this.criptografarSenha(this.dados.senha);
        
        const novoAutor = await this.prisma.autor.create({
          data: {
            nome: this.dados.nome,
            email: this.dados.email,
            senha: senhaCriptografada,
            bio: this.dados.bio,
            avatar: this.dados.avatar,
            ativo: this.dados.ativo !== undefined ? this.dados.ativo : true
          }
        });
        
        this.dados = novoAutor;
      }
      
      return this;
    } catch (error) {
      console.error('Erro ao salvar autor:', error);
      throw error;
    }
  }
  
  
  async delete(): Promise<boolean> {
    try {
      if (!this.existe()) {
        return false;
      }
      
      
      const postsAssociados = await this.prisma.post.count({
        where: { autorId: this.dados.id }
      });
      
      if (postsAssociados > 0) {
        throw new Error('Não é possível excluir autor com posts associados');
      }
      
      await this.prisma.autor.delete({
        where: { id: this.dados.id }
      });
      
      this.dados = {};
      return true;
    } catch (error) {
      console.error('Erro ao excluir autor:', error);
      throw error;
    }
  }
  
  
  async autenticar(email: string, senha: string): Promise<boolean> {
    try {
      const autor = await this.prisma.autor.findUnique({
        where: { email, ativo: true }
      });
      
      if (!autor) {
        return false;
      }
      
      const senhaValida = await bcrypt.compare(senha, autor.senha);
      
      if (senhaValida) {
        this.dados = autor;
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Erro ao autenticar autor:', error);
      return false;
    }
  }
  
  
  static async listarTodos(): Promise<any[]> {
    try {
      const autores = await prisma.autor.findMany({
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
      
      return autores.map(autor => {
        const { senha, ...autorSemSenha } = autor;
        return {
          ...autorSemSenha,
          totalPosts: autor._count.posts
        };
      });
    } catch (error) {
      console.error('Erro ao listar autores:', error);
      return [];
    }
  }
  
  
  public obterDadosSeguro(): any {
    const { senha, ...dadosSeguro } = this.dados;
    return dadosSeguro;
  }
  
  
  private async criptografarSenha(senha: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(senha, salt);
  }
  
  
  async verificarSenha(senha: string): Promise<boolean> {
    if (!this.dados.senha) {
      return false;
    }
    
    return await bcrypt.compare(senha, this.dados.senha);
  }
}