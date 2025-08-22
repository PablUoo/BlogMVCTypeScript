import { AbstractController } from './AbstractController';
import { Categoria } from '../models/Categoria';

export class CategoriaController extends AbstractController {
  
  async execute(): Promise<void> {
    try {
      const metodo = this.obterMetodo();
      
      switch (metodo) {
        case 'GET':
          await this.mostrar();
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
      console.error('Erro no CategoriaController:', error);
      this.retornarErro('Erro ao processar requisição');
    }
  }
  
  
  private async mostrar(): Promise<void> {
    try {
      const slug = this.req.params.slug;
      
      if (!slug) {
        this.retornarErro('Categoria não encontrada', 404);
        return;
      }
      
      
      const categoria = new Categoria();
      const categoriaCarregada = await categoria.load(slug);
      
      if (!categoriaCarregada) {
        this.retornarErro('Categoria não encontrada', 404);
        return;
      }
      
      
      const pagina = this.obterPagina();
      const limite = this.obterLimite();
      
      const { categoria: dadosCategoria, posts, total } = await categoriaCarregada.obterComPosts({
        limite,
        pagina,
        publicados: true
      });
      
      
      const paginacao = this.calcularPaginacao(total, pagina, limite);
      
      
      const dados = {
        titulo: `Categoria: ${dadosCategoria.nome}`,
        categoria: dadosCategoria,
        posts: posts.map(post => ({
          ...post,
          criadoEmFormatado: this.formatarData(post.criadoEm),
          resumoTruncado: post.resumo || this.truncar(post.conteudo, 200)
        })),
        paginacao,
        semResultados: posts.length === 0,
        
        metaDescricao: dadosCategoria.descricao || `Posts da categoria ${dadosCategoria.nome}`
      };
      
      this.renderizar('categorias/show', dados);
      
    } catch (error) {
      console.error('Erro ao mostrar categoria:', error);
      this.retornarErro('Erro ao carregar categoria');
    }
  }
  
  
  private async criar(): Promise<void> {
    try {
      const parametros = this.obterParametros();
      
      
      const erros = this.validarCampos(['nome']);
      
      if (erros.length > 0) {
        this.retornarJson({
          erro: true,
          mensagem: 'Dados inválidos',
          erros
        }, 400);
        return;
      }
      
      
      const categoria = new Categoria();
      categoria.definirDados({
        nome: this.sanitizar(parametros.nome),
        descricao: parametros.descricao ? this.sanitizar(parametros.descricao) : null
      });
      
      const categoriaSalva = await categoria.save();
      
      if (this.req.accepts('html')) {
        this.redirecionar(`/categorias/${categoriaSalva.obter('slug')}`);
      } else {
        this.retornarJson({
          sucesso: true,
          mensagem: 'Categoria criada com sucesso',
          categoria: categoriaSalva.obterDados()
        }, 201);
      }
      
    } catch (error) {
      console.error('Erro ao criar categoria:', error);
      this.retornarErro('Erro ao criar categoria');
    }
  }
  
  
  private async atualizar(): Promise<void> {
    try {
      const id = parseInt(this.req.params.id);
      const parametros = this.obterParametros();
      
      if (!id) {
        this.retornarErro('ID da categoria não fornecido', 400);
        return;
      }
      
      
      const categoria = new Categoria();
      const categoriaCarregada = await categoria.load(id);
      
      if (!categoriaCarregada) {
        this.retornarErro('Categoria não encontrada', 404);
        return;
      }
      
      
      const erros = this.validarCampos(['nome']);
      
      if (erros.length > 0) {
        this.retornarJson({
          erro: true,
          mensagem: 'Dados inválidos',
          erros
        }, 400);
        return;
      }
      
      
      categoriaCarregada.definirDados({
        nome: this.sanitizar(parametros.nome),
        descricao: parametros.descricao ? this.sanitizar(parametros.descricao) : null
      });
      
      const categoriaAtualizada = await categoriaCarregada.save();
      
      if (this.req.accepts('html')) {
        this.redirecionar(`/categorias/${categoriaAtualizada.obter('slug')}`);
      } else {
        this.retornarJson({
          sucesso: true,
          mensagem: 'Categoria atualizada com sucesso',
          categoria: categoriaAtualizada.obterDados()
        });
      }
      
    } catch (error) {
      console.error('Erro ao atualizar categoria:', error);
      this.retornarErro('Erro ao atualizar categoria');
    }
  }
  
  
  private async excluir(): Promise<void> {
    try {
      const id = parseInt(this.req.params.id);
      
      if (!id) {
        this.retornarErro('ID da categoria não fornecido', 400);
        return;
      }
      
      
      const categoria = new Categoria();
      const categoriaCarregada = await categoria.load(id);
      
      if (!categoriaCarregada) {
        this.retornarErro('Categoria não encontrada', 404);
        return;
      }
      
      
      const excluida = await categoriaCarregada.delete();
      
      if (excluida) {
        if (this.req.accepts('html')) {
          this.redirecionar('/categorias');
        } else {
          this.retornarJson({
            sucesso: true,
            mensagem: 'Categoria excluída com sucesso'
          });
        }
      } else {
        this.retornarErro('Erro ao excluir categoria');
      }
      
    } catch (error) {
      console.error('Erro ao excluir categoria:', error);
      if (error instanceof Error && error.message.includes('posts associados')) {
        this.retornarErro('Não é possível excluir categoria com posts associados', 400);
      } else {
        this.retornarErro('Erro ao excluir categoria');
      }
    }
  }
}