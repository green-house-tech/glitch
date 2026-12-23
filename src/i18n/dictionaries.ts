import type { Locale } from './locale';

const en = {
  metaTitle: 'Glitch · Report a bug',
  metaDescription: 'Tell us about a bug or odd behavior in one of the apps.',
  title: 'Report a bug',
  intro: 'Found a bug or something odd? Tell us what happened.',
  requiredNote: 'All fields are required, except attachments.',
  requiredMark: 'Required',
  appLabel: 'App',
  appPlaceholder: 'Choose an app',
  waitlistName: 'mydreamjob waitlist',
  descriptionLabel: 'Description',
  descriptionPlaceholder: 'What did you do, and what happened?',
  characterCount: '{count} of 2,000',
  emailLabel: 'Email',
  emailPlaceholder: 'you@example.com',
  attachmentsLabel: 'Attachments (optional)',
  attachmentsHint:
    'Up to 2 files, only 1 of them a video. PNG, JPG, GIF, MP4, MOV or WEBM, up to 10 MB each.',
  attachmentsInfo: 'Attachment limits and formats',
  chooseFiles: 'Add files',
  selectedFiles: 'Selected files',
  remove: 'Remove',
  removeFile: 'Remove {name}',
  submit: 'Send report',
  notSentTitle: 'Your report is ready, but it was not sent.',
  notSentBody: 'Sending is not available yet.',
  honeypotLabel: 'Leave this field empty',
  errors: {
    appRequired: 'Choose an app.',
    descriptionRequired: 'Write a description.',
    descriptionTooShort:
      'Write at least 50 characters, or attach an image or video.',
    descriptionTooShortWithAttachment: 'Write at least 10 characters.',
    descriptionTooLong: 'Keep the description to 2000 characters or fewer.',
    emailRequired: 'Enter your email.',
    emailInvalid: 'Enter a valid email, like you@example.com.',
    fileType: 'Use only PNG, JPG, GIF, MP4, MOV or WEBM files.',
    fileSize: 'Each file can be at most 10 MB.',
    tooManyFiles: 'Attach at most 2 files.',
    tooManyVideos: 'Attach at most 1 video.',
  },
  fileErrors: {
    fileType: 'Format not accepted',
    fileSize: 'Larger than 10 MB',
  },
};

export type Dictionary = typeof en;

export type ErrorCode = keyof Dictionary['errors'];

const pt: Dictionary = {
  metaTitle: 'Glitch · Relatar um bug',
  metaDescription:
    'Conte sobre um bug ou comportamento estranho em um dos apps.',
  title: 'Relatar um bug',
  intro: 'Encontrou um bug ou algo estranho? Conte o que aconteceu.',
  requiredNote: 'Todos os campos são obrigatórios, menos os anexos.',
  requiredMark: 'Obrigatório',
  appLabel: 'App',
  appPlaceholder: 'Escolha um app',
  waitlistName: 'Lista de espera do mydreamjob',
  descriptionLabel: 'Descrição',
  descriptionPlaceholder: 'O que você fez e o que aconteceu?',
  characterCount: '{count} de 2.000',
  emailLabel: 'E-mail',
  emailPlaceholder: 'voce@exemplo.com',
  attachmentsLabel: 'Anexos (opcional)',
  attachmentsHint:
    'Até 2 arquivos, só 1 deles vídeo. PNG, JPG, GIF, MP4, MOV ou WEBM, até 10 MB cada.',
  attachmentsInfo: 'Limites e formatos dos anexos',
  chooseFiles: 'Adicionar arquivos',
  selectedFiles: 'Arquivos selecionados',
  remove: 'Remover',
  removeFile: 'Remover {name}',
  submit: 'Enviar relato',
  notSentTitle: 'Seu relato está pronto, mas não foi enviado.',
  notSentBody: 'O envio ainda não está disponível.',
  honeypotLabel: 'Deixe este campo vazio',
  errors: {
    appRequired: 'Escolha um app.',
    descriptionRequired: 'Escreva uma descrição.',
    descriptionTooShort:
      'Escreva pelo menos 50 caracteres, ou anexe uma imagem ou um vídeo.',
    descriptionTooShortWithAttachment: 'Escreva pelo menos 10 caracteres.',
    descriptionTooLong: 'A descrição pode ter no máximo 2000 caracteres.',
    emailRequired: 'Informe seu e-mail.',
    emailInvalid: 'Informe um e-mail válido, como voce@exemplo.com.',
    fileType: 'Use apenas arquivos PNG, JPG, GIF, MP4, MOV ou WEBM.',
    fileSize: 'Cada arquivo pode ter no máximo 10 MB.',
    tooManyFiles: 'Anexe no máximo 2 arquivos.',
    tooManyVideos: 'Anexe no máximo 1 vídeo.',
  },
  fileErrors: {
    fileType: 'Formato não aceito',
    fileSize: 'Maior que 10 MB',
  },
};

export const dictionaries: Record<Locale, Dictionary> = { pt, en };
