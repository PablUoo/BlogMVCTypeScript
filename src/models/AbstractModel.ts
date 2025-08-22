import { PrismaClient } from '@prisma/client';
import { prisma } from '../app';

export abstract class AbstractModel {
  protected prisma: PrismaClient;
  protected dados: any = {};
  
  constructor() {
    this.prisma = prisma;
  }
  
  
  abstract load(...args: any[]): Promise<this | null>;
  
  
  abstract save(): Promise<this>;
  
  
  abstract delete(): Promise<boolean>;
  
  
  public obterDados(): any {
    return this.dados;
  }
  
  
  public definirDados(dados: any): void {
    this.dados = { ...this.dados, ...dados };
  }
  
  
  public obter(chave: string): any {
    return this.dados[chave];
  }
  
  
  public definir(chave: string, valor: any): void {
    this.dados[chave] = valor;
  }
  
  
  public existe(): boolean {
    return this.dados.id !== undefined;
  }
  
  
  protected gerarSlug(texto: string): string {
    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') 
      .replace(/[^a-z0-9\s-]/g, '') 
      .replace(/\s+/g, '-') 
      .replace(/-+/g, '-') 
      .trim();
  }
  
  
  protected validarCamposObrigatorios(campos: string[]): void {
    for (const campo of campos) {
      if (!this.dados[campo]) {
        throw new Error(`Campo obrigatório não preenchido: ${campo}`);
      }
    }
  }
}