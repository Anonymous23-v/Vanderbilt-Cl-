export const VANDERBILT_ASSETS = {
  crest: '/assets/aistudio/IMG-20261224-WA0491_46afab36.jpg',
  heroEstate: '/src/assets/images/hero_vanderbilt_estate_1798137744413.jpg',
  sealDetail: '/src/assets/images/heritage_seal_detail_1798137745152.jpg',
} as const;

export const WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/LMynwqIUHkP4jMBLGvym8f?s=sw&p=a&iam=2';

export const MOTTO = 'HONRA • PODER • LEALDADE • LEGADO';

export interface HierarchyMember {
  rank: string;
  name: string;
  order: string;
  roleDescription: string;
}

export const OFFICIAL_HIERARCHY: HierarchyMember[] = [
  {
    rank: 'Alfa',
    name: 'Ney_Rafaella',
    order: '01',
    roleDescription: 'Autoridade suprema e guardiã da visão estratégica do Vanderbilt Clã.',
  },
  {
    rank: 'Beta',
    name: 'MárcioVanderbilt',
    order: '02',
    roleDescription: 'Segundo em comando, responsável pela coordenação, ordem e execução interna.',
  },
  {
    rank: 'Conselheiro',
    name: 'VALLEZVanderbilt',
    order: '03',
    roleDescription: 'Membro do conselho superior dedicado à análise, prudência e disciplina.',
  },
  {
    rank: 'Conselheira',
    name: 'Anaya_Vanderbilt',
    order: '04',
    roleDescription: 'Membro do conselho superior encarregada da harmonia, ética e acolhimento.',
  },
  {
    rank: 'Conselheiro',
    name: 'BertoVanderbilt',
    order: '05',
    roleDescription: 'Membro do conselho superior focado na integridade, mérito e fortalecimento da casa.',
  },
  {
    rank: 'Membro Sénior',
    name: 'Emerson_Maz',
    order: '06',
    roleDescription: 'Referência de antiguidade, lealdade comprovada e exemplo para os novos integrantes.',
  },
];

export interface ConductRule {
  number: string;
  title: string;
  description: string;
}

export const TEN_OFFICIAL_RULES: ConductRule[] = [
  {
    number: '01',
    title: 'Respeito Absoluto',
    description:
      'Tratar todos os membros, aliados e visitantes com dignidade, cortesia e postura exemplar dentro e fora dos espaços oficiais.',
  },
  {
    number: '02',
    title: 'Fidelidade à Hierarquia',
    description:
      'Reconhecer e respeitar as decisões do Alfa, do Beta, dos Conselheiros e dos Membros Séniores na condução da família.',
  },
  {
    number: '03',
    title: 'Sigilo e Discrição',
    description:
      'Assuntos internos, deliberações, contactos e informações pessoais da família nunca devem ser expostos a terceiros.',
  },
  {
    number: '04',
    title: 'Lealdade e União',
    description:
      'Proteger o bom nome do Vanderbilt Clã, evitar intrigas e agir sempre em prol da coesão e da força coletiva.',
  },
  {
    number: '05',
    title: 'Conduta Irrepreensível',
    description:
      'É estritamente proibida qualquer prática desonrosa, provocação gratuita, fraude, assédio ou discurso ofensivo.',
  },
  {
    number: '06',
    title: 'Verdade nas Declarações',
    description:
      'Toda informação prestada no cadastro e na convivência diária deve ser autêntica; omissões ou falsificações invalidam a permanência.',
  },
  {
    number: '07',
    title: 'Compromisso e Presença',
    description:
      'Participar de forma construtiva das orientações, encontros e iniciativas oficiais sempre que convocado pela liderança.',
  },
  {
    number: '08',
    title: 'Zelo pela Identidade',
    description:
      'Utilizar o nome, os símbolos e o lema Vanderbilt com responsabilidade, nunca associando a marca a atos indevidos.',
  },
  {
    number: '09',
    title: 'Resolução Direta de Conflitos',
    description:
      'Divergências devem ser encaminhadas diretamente ao Conselho ou à liderança superior, preservando a paz no grupo oficial.',
  },
  {
    number: '10',
    title: 'Permanência por Mérito',
    description:
      'A entrada no grupo não garante aprovação automática. A admissão e a continuidade dependem da conduta contínua e da avaliação da liderança.',
  },
];

export const FAMILY_OATH =
  'Eu juro, pela minha palavra e pela minha honra, honrar o nome Vanderbilt em cada ato. Comprometo-me a respeitar os seus princípios, guardar discrição sobre os assuntos da casa, acatar a hierarquia legitimamente constituída e caminhar com lealdade ao lado dos meus irmãos e irmãs. Que a minha conduta fortaleça a tradição, preserve o prestígio e dignifique o legado da família.';
