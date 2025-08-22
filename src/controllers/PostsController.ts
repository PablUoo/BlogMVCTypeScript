import { AbstractController } from './AbstractController';
import { Post } from '../models/Post';
import { Categoria } from '../models/Categoria';
import { Tag } from '../models/Tag';
import { Autor } from '../models/Autor';

export class PostsController extends AbstractController {
  
  async execute(): Promise<void> {
    try {
      const metodo = this.obterMetodo();
      
      switch (metodo) {
        case 'GET':
          await this.listar();
          break;
        case 'POST':
          await this.criar();
          break;
        case 'PUT':
          await this.atualizar();
          break;
        case 'DELETE':
          await this.excluir();
          break;
        default:
          this.retornarErro('Método não permitido', 405);
      }
      
    } catch (error) {
      console.error('Erro no PostsController:', error);
      this.retornarErro('Erro ao processar requisição');
    }
  }
  
  
  private async listar(): Promise<void> {
    try {
      const pagina = this.obterPagina();
      const limite = this.obterLimite();
      const busca = this.req.query.busca as string;
      const categoriaId = this.req.query.categoria ? parseInt(this.req.query.categoria as string) : undefined;
      const tagId = this.req.query.tag ? parseInt(this.req.query.tag as string) : undefined;
      const publicados = this.req.query.publicados !== 'false'; 
      
      
      const { posts, total } = await Post.listar({
        limite,
        pagina,
        publicados,
        busca: busca?.trim(),
        categoriaId,
        tagId
      });
      
      
      const [categorias, tags] = await Promise.all([
        Categoria.listarTodas(),
        Tag.listarTodas()
      ]);
      
      
      const paginacao = this.calcularPaginacao(total, pagina, limite);
      
      
      const dados = {
        titulo: 'Todos os Posts',
        posts: posts.map(post => ({
          ...post,
          criadoEmFormatado: this.formatarData(post.criadoEm),
          resumoTruncado: post.resumo || this.truncar(post.conteudo, 200)
        })),
        categorias,
        tags,
        paginacao,
        filtros: {
          busca,
          categoriaId,
          tagId,
          publicados,
          categoriaSelecionada: categoriaId ? categorias.find(c => c.id === categoriaId) : null,
          tagSelecionada: tagId ? tags.find(t => t.id === tagId) : null
        },
        temFiltros: busca || categoriaId || tagId || !publicados,
        semResultados: posts.length === 0
      };
      
      this.renderizar('posts/index', dados);
      
    } catch (error) {
      console.error('Erro ao listar posts:', error);
      this.retornarErro('Erro ao carregar posts');
    }
  }
  
  
  private async criar(): Promise<void> {
    try {
      const parametros = this.obterParametros();
      
      
      const erros = this.validarCampos(['titulo', 'conteudo', 'autorId', 'categoriaId']);
      
      if (erros.length > 0) {
        this.retornarJson({
          erro: true,
          mensagem: 'Dados inválidos',
          erros
        }, 400);
        return;
      }
      
      
      const post = new Post();
      post.definirDados({
        titulo: this.sanitizar(parametros.titulo),
        conteudo: parametros.conteudo,
        resumo: parametros.resumo ? this.sanitizar(parametros.resumo) : null,
        publicado: parametros.publicado === 'true' || parametros.publicado === true,
        autorId: parseInt(parametros.autorId),
        categoriaId: parseInt(parametros.categoriaId),
        tagIds: parametros.tagIds ? parametros.tagIds.map((id: string) => parseInt(id)) : []
      });
      
      const postSalvo = await post.save();
      
      if (this.req.accepts('html')) {
        this.redirecionar(`/posts/${postSalvo.obter('slug')}`);
      } else {
        this.retornarJson({
          sucesso: true,
          mensagem: 'Post criado com sucesso',
          post: postSalvo.obterDados()
        }, 201);
      }
      
    } catch (error) {
      console.error('Erro ao criar post:', error);
      this.retornarErro('Erro ao criar post');
    }
  }
  
  
  private async atualizar(): Promise<void> {
    try {
      const id = parseInt(this.req.params.id);
      const parametros = this.obterParametros();
      
      if (!id) {
        this.retornarErro('ID do post não fornecido', 400);
        return;
      }
      
      
      const post = new Post();
      const postCarregado = await post.load(id);
      
      if (!postCarregado) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }
      
      
      const erros = this.validarCampos(['titulo', 'conteudo']);
      
      if (erros.length > 0) {
        this.retornarJson({
          erro: true,
          mensagem: 'Dados inválidos',
          erros
        }, 400);
        return;
      }
      
      
      postCarregado.definirDados({
        titulo: this.sanitizar(parametros.titulo),
        conteudo: parametros.conteudo,
        resumo: parametros.resumo ? this.sanitizar(parametros.resumo) : null,
        publicado: parametros.publicado === 'true' || parametros.publicado === true,
        categoriaId: parametros.categoriaId ? parseInt(parametros.categoriaId) : postCarregado.obter('categoriaId'),
        tagIds: parametros.tagIds ? parametros.tagIds.map((id: string) => parseInt(id)) : []
      });
      
      const postAtualizado = await postCarregado.save();
      
      if (this.req.accepts('html')) {
        this.redirecionar(`/posts/${postAtualizado.obter('slug')}`);
      } else {
        this.retornarJson({
          sucesso: true,
          mensagem: 'Post atualizado com sucesso',
          post: postAtualizado.obterDados()
        });
      }
      
    } catch (error) {
      console.error('Erro ao atualizar post:', error);
      this.retornarErro('Erro ao atualizar post');
    }
  }
  
  
  private async excluir(): Promise<void> {
    try {
      const id = parseInt(this.req.params.id);
      
      if (!id) {
        this.retornarErro('ID do post não fornecido', 400);
        return;
      }
      
      
      const post = new Post();
      const postCarregado = await post.load(id);
      
      if (!postCarregado) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }
      
      
      const excluido = await postCarregado.delete();
      
      if (excluido) {
        if (this.req.accepts('html')) {
          this.redirecionar('/posts');
        } else {
          this.retornarJson({
            sucesso: true,
            mensagem: 'Post excluído com sucesso'
          });
        }
      } else {
        this.retornarErro('Erro ao excluir post');
      }
      
    } catch (error) {
      console.error('Erro ao excluir post:', error);
      this.retornarErro('Erro ao excluir post');
    }
  }
}