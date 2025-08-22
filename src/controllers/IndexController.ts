import { AbstractController } from './AbstractController';
import { Post } from '../models/Post';
import { Categoria } from '../models/Categoria';
import { Tag } from '../models/Tag';

export class IndexController extends AbstractController {
  
  async execute(): Promise<void> {
    try {
      const pagina = this.obterPagina();
      const limite = this.obterLimite();
      const busca = this.req.query.busca as string;
      const categoriaId = this.req.query.categoria ? parseInt(this.req.query.categoria as string) : undefined;
      const tagId = this.req.query.tag ? parseInt(this.req.query.tag as string) : undefined;
      
      
      const { posts, total } = await Post.listar({
        limite,
        pagina,
        publicados: true,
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
        titulo: busca ? `Resultados para "${busca}"` : 'Página Inicial',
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
          categoriaSelecionada: categoriaId ? categorias.find(c => c.id === categoriaId) : null,
          tagSelecionada: tagId ? tags.find(t => t.id === tagId) : null
        },
        temFiltros: busca || categoriaId || tagId,
        semResultados: posts.length === 0
      };
      
      this.renderizar('index', dados);
      
    } catch (error) {
      console.error('Erro no IndexController:', error);
      this.retornarErro('Erro ao carregar página inicial');
    }
  }
}