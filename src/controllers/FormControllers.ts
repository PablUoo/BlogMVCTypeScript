import { AbstractController } from './AbstractController';
import { Post } from '../models/Post';
import { Categoria } from '../models/Categoria';
import { Tag } from '../models/Tag';
import { Autor } from '../models/Autor';

/**
 * Controller para criação de posts
 */
export class PostCreateController extends AbstractController {
  async execute(): Promise<void> {
    try {
      const metodo = this.obterMetodo();

      if (metodo === 'GET') {
        await this.mostrarFormulario();
      } else if (metodo === 'POST') {
        await this.processarFormulario();
      } else {
        this.retornarErro('Método não permitido', 405);
      }
    } catch (error) {
      console.error('Erro no PostCreateController:', error);
      this.retornarErro('Erro ao processar formulário');
    }
  }

  private async mostrarFormulario(): Promise<void> {
    try {
      const [categorias, tags, autores] = await Promise.all([
        Categoria.listarTodas(),
        Tag.listarTodas(),
        Autor.listarTodos()
      ]);

      const dados = {
        titulo: 'Criar Novo Post',
        categorias,
        tags,
        autores,
        post: {},
        editando: false
      };

      this.renderizar('posts/form', dados);
    } catch (error) {
      console.error('Erro ao mostrar formulário de post:', error);
      this.retornarErro('Erro ao carregar formulário');
    }
  }

  private async processarFormulario(): Promise<void> {
    try {
      const parametros = this.obterParametros();

      
      const erros = this.validarCampos(['titulo', 'conteudo', 'autorId', 'categoriaId']);

      if (erros.length > 0) {
        const [categorias, tags, autores] = await Promise.all([
          Categoria.listarTodas(),
          Tag.listarTodas(),
          Autor.listarTodos()
        ]);

        const dados = {
          titulo: 'Criar Novo Post',
          categorias,
          tags,
          autores,
          post: parametros,
          erros,
          editando: false
        };

        this.renderizar('posts/form', dados);
        return;
      }

      
      const post = new Post();
      post.definirDados({
        titulo: this.sanitizar(parametros.titulo),
        conteudo: parametros.conteudo,
        resumo: parametros.resumo ? this.sanitizar(parametros.resumo) : null,
        publicado: parametros.publicado === 'on' || parametros.publicado === 'true',
        autorId: parseInt(parametros.autorId),
        categoriaId: parseInt(parametros.categoriaId),
        tagIds: parametros.tagIds
          ? (Array.isArray(parametros.tagIds)
              ? parametros.tagIds.map((id: string) => parseInt(id))
              : [parseInt(parametros.tagIds)])
          : []
      });

      const postSalvo = await post.save();

      this.redirecionar(`/posts/${postSalvo.obter('slug')}`);
    } catch (error) {
      console.error('Erro ao processar formulário de post:', error);
      this.retornarErro('Erro ao salvar post');
    }
  }
}

/**
 * Controller para edição de posts
 */
export class PostEditController extends AbstractController {
  async execute(): Promise<void> {
    try {
      const metodo = this.obterMetodo();

      if (metodo === 'GET') {
        await this.mostrarFormulario();
      } else if (metodo === 'POST') {
        await this.processarFormulario();
      } else {
        this.retornarErro('Método não permitido', 405);
      }
    } catch (error) {
      console.error('Erro no PostEditController:', error);
      this.retornarErro('Erro ao processar formulário');
    }
  }

  private async mostrarFormulario(): Promise<void> {
    try {
      const slug = this.req.params.slug;

      if (!slug) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }

      const post = new Post();
      const postCarregado = await post.load(slug);

      if (!postCarregado) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }

      const [categorias, tags, autores] = await Promise.all([
        Categoria.listarTodas(),
        Tag.listarTodas(),
        Autor.listarTodos()
      ]);

      const dadosPost = postCarregado.obterDados();

      const dados = {
        titulo: `Editar Post: ${dadosPost.titulo}`,
        categorias,
        tags,
        autores,
        post: {
          ...dadosPost,
          tagIds: dadosPost.tags ? dadosPost.tags.map((tag: any) => tag.id) : []
        },
        editando: true
      };

      this.renderizar('posts/form', dados);
    } catch (error) {
      console.error('Erro ao mostrar formulário de edição:', error);
      this.retornarErro('Erro ao carregar formulário');
    }
  }

  private async processarFormulario(): Promise<void> {
    try {
      const slug = this.req.params.slug;
      const parametros = this.obterParametros();

      if (!slug) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }

      const post = new Post();
      const postCarregado = await post.load(slug);

      if (!postCarregado) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }

      const erros = this.validarCampos(['titulo', 'conteudo']);
      if (erros.length > 0) {
        const [categorias, tags, autores] = await Promise.all([
          Categoria.listarTodas(),
          Tag.listarTodas(),
          Autor.listarTodos()
        ]);

        const dados = {
          titulo: `Editar Post: ${parametros.titulo || 'Post'}`,
          categorias,
          tags,
          autores,
          post: {
            ...postCarregado.obterDados(),
            ...parametros,
            tagIds: parametros.tagIds
              ? (Array.isArray(parametros.tagIds)
                  ? parametros.tagIds.map((id: string) => parseInt(id))
                  : [parseInt(parametros.tagIds)])
              : []
          },
          editando: true,
          erros
        };

        this.renderizar('posts/form', dados);
        return;
      }

      postCarregado.definirDados({
        titulo: this.sanitizar(parametros.titulo),
        conteudo: parametros.conteudo,
        resumo: parametros.resumo ? this.sanitizar(parametros.resumo) : null,
        publicado: parametros.publicado === 'on' || parametros.publicado === 'true',
        categoriaId: parseInt(parametros.categoriaId),
        tagIds: parametros.tagIds
          ? (Array.isArray(parametros.tagIds)
              ? parametros.tagIds.map((id: string) => parseInt(id))
              : [parseInt(parametros.tagIds)])
          : []
      });

      const postAtualizado = await postCarregado.save();

      this.redirecionar(`/posts/${postAtualizado.obter('slug')}`);
    } catch (error) {
      console.error('Erro ao processar edição de post:', error);
      this.retornarErro('Erro ao atualizar post');
    }
  }
}

/**
 * Controller para criação de categorias
 */
export class CategoryCreateController extends AbstractController {
  async execute(): Promise<void> {
    try {
      const metodo = this.obterMetodo();

      if (metodo === 'GET') {
        await this.mostrarFormulario();
      } else if (metodo === 'POST') {
        await this.processarFormulario();
      } else {
        this.retornarErro('Método não permitido', 405);
      }
    } catch (error) {
      console.error('Erro no CategoryCreateController:', error);
      this.retornarErro('Erro ao processar formulário');
    }
  }

  private async mostrarFormulario(): Promise<void> {
    const dados = {
      titulo: 'Criar Nova Categoria',
      categoria: {}
    };

    this.renderizar('categorias/form', dados);
  }

  private async processarFormulario(): Promise<void> {
    try {
      const parametros = this.obterParametros();
      const erros = this.validarCampos(['nome']);

      if (erros.length > 0) {
        const dados = {
          titulo: 'Criar Nova Categoria',
          categoria: parametros,
          erros
        };

        this.renderizar('categorias/form', dados);
        return;
      }

      const categoria = new Categoria();
      categoria.definirDados({
        nome: this.sanitizar(parametros.nome),
        descricao: parametros.descricao ? this.sanitizar(parametros.descricao) : null
      });

      const categoriaSalva = await categoria.save();

      this.redirecionar(`/categorias/${categoriaSalva.obter('slug')}`);
    } catch (error) {
      console.error('Erro ao processar formulário de categoria:', error);
      this.retornarErro('Erro ao salvar categoria');
    }
  }
}

/**
 * Controller para criação de tags
 */
export class TagCreateController extends AbstractController {
  async execute(): Promise<void> {
    try {
      const metodo = this.obterMetodo();

      if (metodo === 'GET') {
        await this.mostrarFormulario();
      } else if (metodo === 'POST') {
        await this.processarFormulario();
      } else {
        this.retornarErro('Método não permitido', 405);
      }
    } catch (error) {
      console.error('Erro no TagCreateController:', error);
      this.retornarErro('Erro ao processar formulário');
    }
  }

  private async mostrarFormulario(): Promise<void> {
    const dados = {
      titulo: 'Criar Nova Tag',
      tag: {}
    };

    this.renderizar('tags/form', dados);
  }

  private async processarFormulario(): Promise<void> {
    try {
      const parametros = this.obterParametros();
      const erros = this.validarCampos(['nome']);

      if (erros.length > 0) {
        const dados = {
          titulo: 'Criar Nova Tag',
          tag: parametros,
          erros
        };

        this.renderizar('tags/form', dados);
        return;
      }

      const tag = new Tag();
      tag.definirDados({
        nome: this.sanitizar(parametros.nome),
        cor: parametros.cor || undefined
      });

      const tagSalva = await tag.save();

      this.redirecionar(`/tags/${tagSalva.obter('slug')}`);
    } catch (error) {
      console.error('Erro ao processar formulário de tag:', error);
      this.retornarErro('Erro ao salvar tag');
    }
  }
}
