import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed do banco de dados...');

  
  await prisma.postTag.deleteMany();
  await prisma.post.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.categoria.deleteMany();
  await prisma.autor.deleteMany();

  console.log('🗑️  Dados existentes removidos');

  
  const senhaCriptografada = await bcrypt.hash('123456', 10);

  const autor1 = await prisma.autor.create({
    data: {
      nome: 'Autor1',
      email: 'Autor1@gmail.com',
      senha: senhaCriptografada,
      bio: 'Desenvolvedor Full Stack apaixonado por tecnologia e inovação.',
      ativo: true,
    },
  });

  const autor2 = await prisma.autor.create({
    data: {
      nome: 'Autor2',
      email: 'Autor1@gmail.com',
      senha: senhaCriptografada,
      bio: 'Designer UX/UI com mais de 5 anos de experiência.',
      ativo: true,
    },
  });

  console.log('Autores criados');

  
  const [catTec, catWeb] = await Promise.all([
    prisma.categoria.create({
      data: {
        nome: 'Tecnologia',
        slug: 'tecnologia',
        descricao: 'Artigos sobre as últimas tendências em tecnologia.',
      },
    }),
    prisma.categoria.create({
      data: {
        nome: 'Web Development',
        slug: 'web-development',
        descricao: 'Tudo sobre desenvolvimento web moderno.',
      },
    }),
  ]);

  console.log('Categorias criadas');

  
  const [tagNode, tagTS, tagReact] = await Promise.all([
    prisma.tag.create({ data: { nome: 'Node.js', slug: 'nodejs', cor: '#339933' } }),
    prisma.tag.create({ data: { nome: 'TypeScript', slug: 'typescript', cor: '#3178c6' } }),
    prisma.tag.create({ data: { nome: 'React', slug: 'react', cor: '#61dafb' } }),
  ]);

  console.log('Tags criadas');

  
  const post1 = await prisma.post.create({
    data: {
      titulo: 'Introdução ao Node.js',
      conteudo: 'Conteúdo completo sobre Node.js...',
      resumo: 'Aprenda os fundamentos do Node.js.',
      slug: 'introducao-nodejs',
      publicado: true,
      autorId: autor1.id,
      categoriaId: catTec.id,
      tags: {
        create: [
          { tagId: tagNode.id },
          { tagId: tagTS.id },
        ],
      },
    },
  });

  const post2 = await prisma.post.create({
    data: {
      titulo: 'Começando com React',
      conteudo: 'Passo a passo para criar seu primeiro app React...',
      resumo: 'React para iniciantes.',
      slug: 'comecando-com-react',
      publicado: true,
      autorId: autor2.id,
      categoriaId: catWeb.id,
      tags: {
        create: [
          { tagId: tagReact.id },
          { tagId: tagTS.id },
        ],
      },
    },
  });

  console.log('📝 Posts criados:', [post1.slug, post2.slug]);
}

main()
  .then(() => {
    console.log('🌱 Seed concluído!');
    return prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Erro no seed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
