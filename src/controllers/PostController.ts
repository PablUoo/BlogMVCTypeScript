import { AbstractController } from './AbstractController';
import { Post } from '../models/Post';

export class PostController extends AbstractController {
  
  async execute(): Promise<void> {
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
      
      const dadosPost = postCarregado.obterDados();
      
      
      if (!dadosPost.publicado) {
        this.retornarErro('Post não encontrado', 404);
        return;
      }
      
      
      const { posts: postsRelacionados } = await Post.listar({
        limite: 4,
        categoriaId: dadosPost.categoriaId,
        publicados: true
      });
      
      
      const postsRelacionadosFiltrados = postsRelacionados.filter(p => p.id !== dadosPost.id);
      
      
      const dados = {
        titulo: dadosPost.titulo,
        post: {
          ...dadosPost,
          criadoEmFormatado: this.formatarData(dadosPost.criadoEm),
          atualizadoEmFormatado: this.formatarData(dadosPost.atualizadoEm),
          conteudoFormatado: this.formatarConteudo(dadosPost.conteudo)
        },
        postsRelacionados: postsRelacionadosFiltrados.map(p => ({
          ...p,
          criadoEmFormatado: this.formatarData(p.criadoEm),
          resumoTruncado: p.resumo || this.truncar(p.conteudo, 150)
        })),
        temPostsRelacionados: postsRelacionadosFiltrados.length > 0,
        
        metaDescricao: dadosPost.resumo || this.truncar(dadosPost.conteudo, 160),
        metaAutor: dadosPost.autor.nome,
        metaData: dadosPost.criadoEm
      };
      
      this.renderizar('posts/show', dados);
      
    } catch (error) {
      console.error('Erro no PostController:', error);
      this.retornarErro('Erro ao carregar post');
    }
  }
  
  
  private formatarConteudo(conteudo: string): string {
    if (!conteudo) return '';
    
    return conteudo
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^/, '<p>')
      .replace(/$/, '</p>');
  }
}