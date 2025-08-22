import { AbstractController } from './AbstractController';
import { Tag } from '../models/Tag';

export class TagController extends AbstractController {
  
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
      console.error('Erro no TagController:', error);
      this.retornarErro('Erro ao processar requisição');
    }
  }
  
  
  private async mostrar(): Promise<void> {
    try {
      const slug = this.req.params.slug;
      
      if (!slug) {
        this.retornarErro('Tag não encontrada', 404);
        return;
      }
      
      
      const tag = new Tag();
      const tagCarregada = await tag.load(slug);
      
      if (!tagCarregada) {
        this.retornarErro('Tag não encontrada', 404);
        return;
      }
      
      
      const pagina = this.obterPagina();
      const limite = this.obterLimite();
      
      const { tag: dadosTag, posts, total } = await tagCarregada.obterComPosts({
        limite,
        pagina,
        publicados: true
      });
      
      
      const paginacao = this.calcularPaginacao(total, pagina, limite);
      
      
      const dados = {
        titulo: `Tag: ${dadosTag.nome}`,
        tag: dadosTag,
        posts: posts.map(post => ({
          ...post,
          criadoEmFormatado: this.formatarData(post.criadoEm),
          resumoTruncado: post.resumo || this.truncar(post.conteudo, 200)
        })),
        paginacao,
        semResultados: posts.length === 0,
        
        metaDescricao: `Posts relacionados à tag ${dadosTag.nome}`
      };
      
      this.renderizar('tags/show', dados);
      
    } catch (error) {
      console.error('Erro ao mostrar tag:', error);
      this.retornarErro('Erro ao carregar tag');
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
      
      
      const tag = new Tag();
      tag.definirDados({
        nome: this.sanitizar(parametros.nome),
        cor: parametros.cor || undefined
      });
      
      const tagSalva = await tag.save();
      
      if (this.req.accepts('html')) {
        this.redirecionar(`/tags/${tagSalva.obter('slug')}`);
      } else {
        this.retornarJson({
          sucesso: true,
          mensagem: 'Tag criada com sucesso',
          tag: tagSalva.obterDados()
        }, 201);
      }
      
    } catch (error) {
      console.error('Erro ao criar tag:', error);
      this.retornarErro('Erro ao criar tag');
    }
  }
  
  
  private async atualizar(): Promise<void> {
    try {
      const id = parseInt(this.req.params.id);
      const parametros = this.obterParametros();
      
      if (!id) {
        this.retornarErro('ID da tag não fornecido', 400);
        return;
      }
      
      
      const tag = new Tag();
      const tagCarregada = await tag.load(id);
      
      if (!tagCarregada) {
        this.retornarErro('Tag não encontrada', 404);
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
      
      
      tagCarregada.definirDados({
        nome: this.sanitizar(parametros.nome),
        cor: parametros.cor || tagCarregada.obter('cor')
      });
      
      const tagAtualizada = await tagCarregada.save();
      
      if (this.req.accepts('html')) {
        this.redirecionar(`/tags/${tagAtualizada.obter('slug')}`);
      } else {
        this.retornarJson({
          sucesso: true,
          mensagem: 'Tag atualizada com sucesso',
          tag: tagAtualizada.obterDados()
        });
      }
      
    } catch (error) {
      console.error('Erro ao atualizar tag:', error);
      this.retornarErro('Erro ao atualizar tag');
    }
  }
  
  
  private async excluir(): Promise<void> {
    try {
      const id = parseInt(this.req.params.id);
      
      if (!id) {
        this.retornarErro('ID da tag não fornecido', 400);
        return;
      }
      
      
      const tag = new Tag();
      const tagCarregada = await tag.load(id);
      
      if (!tagCarregada) {
        this.retornarErro('Tag não encontrada', 404);
        return;
      }
      
      
      const excluida = await tagCarregada.delete();
      
      if (excluida) {
        if (this.req.accepts('html')) {
          this.redirecionar('/tags');
        } else {
          this.retornarJson({
            sucesso: true,
            mensagem: 'Tag excluída com sucesso'
          });
        }
      } else {
        this.retornarErro('Erro ao excluir tag');
      }
      
    } catch (error) {
      console.error('Erro ao excluir tag:', error);
      this.retornarErro('Erro ao excluir tag');
    }
  }
}