import { Request, Response } from 'express';

export abstract class AbstractController {
  protected req: Request;
  protected res: Response;
  
  constructor(req: Request, res: Response) {
    this.req = req;
    this.res = res;
  }
  
  
  abstract execute(): Promise<void>;
  
  
  protected obterParametros(): any {
    return {
      ...this.req.query,
      ...this.req.params,
      ...this.req.body
    };
  }
  
  
  protected obterMetodo(): string {
    return this.req.method;
  }
  
  
  protected renderizar(template: string, dados: any = {}): void {
    const dadosCompletos = {
      ...dados,
      req: this.req,
      metodo: this.obterMetodo(),
      url: this.req.originalUrl,
      titulo: dados.titulo || 'Blog MVC',
      ano: new Date().getFullYear()
    };
    
    this.res.render(template, dadosCompletos);
  }
  
  
  protected retornarJson(dados: any, status: number = 200): void {
    this.res.status(status).json(dados);
  }
  
  
  protected redirecionar(url: string, status: number = 302): void {
    this.res.redirect(status, url);
  }
  
  
  protected retornarErro(mensagem: string, status: number = 500): void {
    if (this.req.accepts('html')) {
      this.renderizar('erro', {
        titulo: 'Erro',
        mensagem,
        status
      });
    } else {
      this.retornarJson({
        erro: true,
        mensagem,
        status
      }, status);
    }
  }
  
  
  protected obterPagina(): number {
    const pagina = parseInt(this.req.query.pagina as string) || 1;
    return pagina > 0 ? pagina : 1;
  }
  
  
  protected obterLimite(): number {
    const limite = parseInt(this.req.query.limite as string) || 10;
    return limite > 0 && limite <= 100 ? limite : 10;
  }
  
  
  protected calcularPaginacao(total: number, pagina: number, limite: number): any {
    const totalPaginas = Math.ceil(total / limite);
    const paginaAnterior = pagina > 1 ? pagina - 1 : null;
    const proximaPagina = pagina < totalPaginas ? pagina + 1 : null;
    
    return {
      total,
      totalPaginas,
      paginaAtual: pagina,
      limite,
      paginaAnterior,
      proximaPagina,
      temPaginaAnterior: paginaAnterior !== null,
      temProximaPagina: proximaPagina !== null
    };
  }
  
  
  protected validarCampos(campos: string[]): string[] {
    const erros: string[] = [];
    const parametros = this.obterParametros();
    
    for (const campo of campos) {
      if (!parametros[campo] || parametros[campo].toString().trim() === '') {
        erros.push(`Campo '${campo}' é obrigatório`);
      }
    }
    
    return erros;
  }
  
  
  protected sanitizar(texto: string): string {
    if (!texto) return '';
    
    return texto
      .toString()
      .trim()
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, '');
  }
  
  
  protected formatarData(data: Date): string {
    if (!data) return '';
    
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(data));
  }
  
  
  protected truncar(texto: string, limite: number = 150): string {
    if (!texto) return '';
    
    if (texto.length <= limite) {
      return texto;
    }
    
    return texto.substring(0, limite).trim() + '...';
  }
}