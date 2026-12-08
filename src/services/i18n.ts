import enLocale from '../locales/en.json';
import ptBrLocale from '../locales/pt-BR.json';
import esLocale from '../locales/es.json';
import type { UiLang } from '../types/verse';

export const MAX_VERSE_CHARS = 5000;
export const MAX_REFERENCE_CHARS = 100;
export const MAX_CUSTOM_DESC_CHARS = 2000;

const UNSAFE_TEXT_RE =
  // eslint-disable-next-line no-control-regex
  /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

export function sanitizeText(text: string, maxLength?: number): string {
  const cleaned = text.replace(UNSAFE_TEXT_RE, '');
  if (maxLength !== undefined && cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength);
  }
  return cleaned;
}

const PWA_EXTRA_STRINGS: Record<'en' | 'pt-BR' | 'es', Record<string, string>> = {
  en: {
    app_title: 'Inclusive Bible',
    theme_tooltip: 'Toggle dark mode',
    accessibility_settings_tooltip: 'Accessibility options',
    accessibility_settings_title: 'Accessibility Display',
    preview_card_title: 'Live Preview',
    collapse_preview_tooltip: 'Collapse preview',
    text_position_label: 'Vertical text position',
    center_btn: 'Center',
    close_btn: 'Close',
    vision_sim_button: 'Vision Check',
    vision_sim_dialog_title: 'Vision & Contrast Simulator',
    vision_sim_dialog_subtitle: 'Preview how readers with color vision differences or low vision experience your card.',
    contrast_aaa_pass: 'WCAG AAA',
    contrast_aa_pass: 'WCAG AA',
    contrast_aa_fail: 'Low Contrast',
    fetching_verse_text: 'Loading Scripture...',
    verse_not_found_error: 'Could not load verses right now. Check connection or try another chapter.',
    all_books_filter: 'All',
    old_testament_filter: 'OT',
    new_testament_filter: 'NT',
    clear_bg_tooltip: 'Reset to default background',
    install_banner_title: 'Install on your iPhone or iPad',
    install_banner_ios:
      'Tap the Share button in Safari, then choose "Add to Home Screen" for full-screen offline reading.',
    install_banner_action: 'Install App',
    install_banner_dismiss: 'Dismiss install tip',
    offline_badge: 'Offline',
    online_badge: 'Online',
    offline_ready_chapters: '{count} chapters saved offline',
    read_chapter_btn: 'Read Chapter',
    download_book_offline: 'Save Book Offline',
    book_saved_offline: 'Book saved offline',
    downloading_book: 'Saving {done}/{total}...',
    tap_verse_to_use: 'Tap a verse to select it, or tap a second verse for a range',
    selected_range_label: 'Selected: {ref}',
    use_selected_verses: 'Use in Card',
    download_png_btn: 'Download PNG',
    share_copied_notice: 'PNG ready! Caption & Alt-Text copied to clipboard.',
    share_fallback_downloaded:
      'Downloaded PNG and copied Alt-Text + Caption to clipboard.',
    share_cancelled_notice: 'Share cancelled.',
    speech_unavailable_msg:
      'Voice narration is not supported in this browser.',
    prev_chapter: 'Previous',
    next_chapter: 'Next',
    read_bible_title: 'Bible Reader',
    offline_search_hint: 'Offline mode: searching saved chapters on device.',
    toggle_on_label: 'ON',
    toggle_off_label: 'OFF',
    status_palette_preview_label: 'Status Palette',
    status_pass_sample: 'Pass',
    status_warn_sample: 'Alert',
    status_fail_sample: 'Low',
    done_btn: 'Done',
    custom_preset_label: 'Custom',
    voice_select_label: 'Voice Model:',
    voice_auto_option: 'Auto (Recommended)',
    voice_fallback_male_hint: 'No native Male voice is installed for this language on your device; using deeper pitch fallback. Download male voices in iOS Settings → Accessibility → Spoken Content → Voices.',
    main_tab_bible: 'Bible',
    main_tab_share: 'Share',
    share_selected_in_card: 'Share in Card',
    include_audio_hint: 'Generates a shareable .wav narration alongside your verse card.',
    generate_with_audio_btn: 'Generate Image + Audio',
    downloading_voice_model: 'Preparing offline voice ({pct}%)...',
    synthesizing_audio_msg: 'Generating audio narration...',
    ready_to_share_title: 'Content Ready to Share',
    share_image_and_audio_btn: 'Share Image + Audio',
    share_audio_only_btn: 'Share Audio',
    download_audio_btn: 'Download Audio (.wav)',
    audio_generation_error: 'Could not generate audio file. Check connection on first voice setup or retry.',
    audio_shared_fallback_msg: 'Audio .wav downloaded and image shared with Alt-Text & Caption!',
    highlight_yellow: 'Yellow',
    highlight_green: 'Green',
    highlight_pink: 'Pink',
    highlight_blue: 'Blue',
    remove_highlight_btn: 'Remove highlight',
    copy_verses_btn: 'Copy',
    share_verses_text_btn: 'Share',
    share_card_short_btn: 'Card',
    verses_copied_toast: 'Selected verses copied!',
    dyslexia_ui_title: 'Dyslexia-Friendly Mode',
    dyslexia_ui_subtitle: 'Uses Lexend font, wider spacing, and soft low-glare cream surfaces.',
    voice_neural_male_auto: 'Neural Male — {model}',
    preview_tap_to_play_hint: 'Male voice ready — tap play on the audio bar below.',
    preview_neural_offline_fallback: 'Connect once to download the offline Male voice; using device voice for now.',
    voice_neural_male_badge: 'Uses built-in natural Neural Male voice (cached offline after first play).',
    share_image_only_btn: 'Share Image',
    ready_to_share_tip: 'Alt-Text & Caption are copied automatically so you can paste them after picking an app. If an app accepts one file type at a time, share Image and Audio separately.',
    creating_video_msg: 'Creating video with audio...',
    share_video_btn: 'Share Video (Image + Audio)',
    download_video_btn: 'Download Video (.mp4)',
    video_shared_notice: 'Video ready! Alt-Text & Caption copied to clipboard — paste in WhatsApp or your app.',
  },
  'pt-BR': {
    app_title: 'Bíblia Inclusiva',
    theme_tooltip: 'Alternar modo escuro',
    accessibility_settings_tooltip: 'Opções de acessibilidade',
    accessibility_settings_title: 'Exibição Acessível',
    preview_card_title: 'Prévia em Tempo Real',
    collapse_preview_tooltip: 'Recolher prévia',
    text_position_label: 'Posição vertical do texto',
    center_btn: 'Centralizar',
    close_btn: 'Fechar',
    vision_sim_button: 'Simulador Visual',
    vision_sim_dialog_title: 'Simulador de Visão e Contraste',
    vision_sim_dialog_subtitle: 'Veja como pessoas com daltonismo ou baixa visão enxergam o seu card.',
    contrast_aaa_pass: 'WCAG AAA',
    contrast_aa_pass: 'WCAG AA',
    contrast_aa_fail: 'Baixo Contraste',
    fetching_verse_text: 'Carregando capítulo...',
    verse_not_found_error: 'Não foi possível carregar este capítulo no momento.',
    all_books_filter: 'Todos',
    old_testament_filter: 'AT',
    new_testament_filter: 'NT',
    clear_bg_tooltip: 'Voltar para o fundo padrão',
    install_banner_title: 'Instale no iPhone ou iPad',
    install_banner_ios:
      'Toque em Compartilhar no Safari e selecione "Adicionar à Tela de Início" para usar offline em tela cheia.',
    install_banner_action: 'Instalar App',
    install_banner_dismiss: 'Dispensar aviso de instalação',
    offline_badge: 'Offline',
    online_badge: 'Online',
    offline_ready_chapters: '{count} capítulos salvos offline',
    read_chapter_btn: 'Ler Capítulo',
    download_book_offline: 'Salvar Livro Offline',
    book_saved_offline: 'Livro salvo offline',
    downloading_book: 'Salvando {done}/{total}...',
    tap_verse_to_use: 'Toque em um versículo ou escolha início e fim para selecionar trecho',
    selected_range_label: 'Selecionado: {ref}',
    use_selected_verses: 'Usar no Card',
    download_png_btn: 'Baixar PNG',
    share_copied_notice:
      'Imagem pronta! Legenda e Alt-Text copiados para a área de transferência.',
    share_fallback_downloaded:
      'PNG baixado e Alt-Text + Legenda copiados para a área de transferência.',
    share_cancelled_notice: 'Compartilhamento cancelado.',
    speech_unavailable_msg:
      'Narração por voz não é suportada neste navegador.',
    prev_chapter: 'Anterior',
    next_chapter: 'Próximo',
    read_bible_title: 'Leitor Bíblico',
    offline_search_hint: 'Modo offline: buscando nos capítulos salvos no aparelho.',
    toggle_on_label: 'ATIVADO',
    toggle_off_label: 'DESAT.',
    status_palette_preview_label: 'Cores de Status',
    status_pass_sample: 'Aprovado',
    status_warn_sample: 'Alerta',
    status_fail_sample: 'Baixo',
    done_btn: 'Concluir',
    custom_preset_label: 'Personalizado',
    voice_select_label: 'Modelo de Voz:',
    voice_auto_option: 'Automático (Recomendado)',
    voice_fallback_male_hint: 'Nenhuma voz masculina nativa está instalada para este idioma no aparelho; usando tom mais grave. Você pode baixar vozes masculinas em Ajustes do iOS → Acessibilidade → Conteúdo Falado → Vozes.',
    main_tab_bible: 'Bíblia',
    main_tab_share: 'Compartilhar',
    share_selected_in_card: 'Compartilhar no Card',
    include_audio_hint: 'Gera um arquivo de áudio .wav junto com o seu card para compartilhar.',
    generate_with_audio_btn: 'Gerar Imagem + Áudio',
    downloading_voice_model: 'Preparando voz offline ({pct}%)...',
    synthesizing_audio_msg: 'Gerando narração em áudio...',
    ready_to_share_title: 'Conteúdo Pronto para Compartilhar',
    share_image_and_audio_btn: 'Compartilhar Imagem + Áudio',
    share_audio_only_btn: 'Compartilhar Áudio',
    download_audio_btn: 'Baixar Áudio (.wav)',
    audio_generation_error: 'Não foi possível gerar o áudio. Verifique a conexão na primeira vez ou tente novamente.',
    audio_shared_fallback_msg: 'Áudio .wav baixado e imagem compartilhada com Alt-Text e Legenda!',
    highlight_yellow: 'Amarelo',
    highlight_green: 'Verde',
    highlight_pink: 'Rosa',
    highlight_blue: 'Azul',
    remove_highlight_btn: 'Remover destaque',
    copy_verses_btn: 'Copiar',
    share_verses_text_btn: 'Compartilhar',
    share_card_short_btn: 'Card',
    verses_copied_toast: 'Versículos copiados!',
    dyslexia_ui_title: 'Modo Amigável para Dislexia',
    dyslexia_ui_subtitle: 'Usa fonte Lexend, maior espaçamento entre letras/palavras e fundo creme suave.',
    voice_neural_male_auto: 'Masculina Neural — {model}',
    preview_tap_to_play_hint: 'Voz masculina pronta — toque em reproduzir na barra de áudio abaixo.',
    preview_neural_offline_fallback: 'Conecte-se uma vez para baixar a voz masculina offline; usando a voz do aparelho por enquanto.',
    voice_neural_male_badge: 'Usa voz masculina neural natural integrada (salva offline após a primeira reprodução).',
    share_image_only_btn: 'Compartilhar Imagem',
    ready_to_share_tip: 'Alt-Text e Legenda são copiados automaticamente para você colar no app escolhido. Se o app aceitar um tipo de arquivo por vez, compartilhe Imagem e Áudio separadamente.',
    creating_video_msg: 'Criando vídeo com áudio...',
    share_video_btn: 'Compartilhar Vídeo (Imagem + Áudio)',
    download_video_btn: 'Baixar Vídeo (.mp4)',
    video_shared_notice: 'Vídeo pronto! Alt-Text e Legenda copiados — cole no WhatsApp ou no app escolhido.',
  },
  es: {
    app_title: 'Biblia Inclusiva',
    theme_tooltip: 'Cambiar modo oscuro',
    accessibility_settings_tooltip: 'Opciones de accesibilidad',
    accessibility_settings_title: 'Pantalla Accesible',
    preview_card_title: 'Vista Previa',
    collapse_preview_tooltip: 'Contraer vista previa',
    text_position_label: 'Posición vertical del texto',
    center_btn: 'Centrar',
    close_btn: 'Cerrar',
    vision_sim_button: 'Simulador Visual',
    vision_sim_dialog_title: 'Simulador de Visión y Contraste',
    vision_sim_dialog_subtitle: 'Comprueba cómo ven tu tarjeta personas con daltonismo o baja visión.',
    contrast_aaa_pass: 'WCAG AAA',
    contrast_aa_pass: 'WCAG AA',
    contrast_aa_fail: 'Bajo Contraste',
    fetching_verse_text: 'Cargando capítulo...',
    verse_not_found_error: 'No se pudo cargar este capítulo en este momento.',
    all_books_filter: 'Todos',
    old_testament_filter: 'AT',
    new_testament_filter: 'NT',
    clear_bg_tooltip: 'Volver al fondo predeterminado',
    install_banner_title: 'Instala en tu iPhone o iPad',
    install_banner_ios:
      'Toca el botón Compartir en Safari y elige "Agregar a inicio" para leer sin conexión y a pantalla completa.',
    install_banner_action: 'Instalar App',
    install_banner_dismiss: 'Ocultar aviso de instalación',
    offline_badge: 'Sin conexión',
    online_badge: 'En línea',
    offline_ready_chapters: '{count} capítulos guardados sin conexión',
    read_chapter_btn: 'Leer Capítulo',
    download_book_offline: 'Guardar Libro Offline',
    book_saved_offline: 'Libro guardado sin conexión',
    downloading_book: 'Guardando {done}/{total}...',
    tap_verse_to_use: 'Toca un versículo o elige inicio y fin para seleccionar un rango',
    selected_range_label: 'Seleccionado: {ref}',
    use_selected_verses: 'Usar en Tarjeta',
    download_png_btn: 'Descargar PNG',
    share_copied_notice:
      '¡Imagen lista! Texto alternativo y pie copiados al portapapeles.',
    share_fallback_downloaded:
      'PNG descargado y Texto Alternativo + Pie copiados al portapapeles.',
    share_cancelled_notice: 'Compartir cancelado.',
    speech_unavailable_msg:
      'La narración por voz no es compatible con este navegador.',
    prev_chapter: 'Anterior',
    next_chapter: 'Siguiente',
    read_bible_title: 'Lector Bíblico',
    offline_search_hint:
      'Modo sin conexión: buscando en capítulos guardados en el dispositivo.',
    toggle_on_label: 'ACTIVADO',
    toggle_off_label: 'DESACT.',
    status_palette_preview_label: 'Colores de Estado',
    status_pass_sample: 'Aprobado',
    status_warn_sample: 'Alerta',
    status_fail_sample: 'Bajo',
    done_btn: 'Listo',
    custom_preset_label: 'Personalizado',
    voice_select_label: 'Modelo de Voz:',
    voice_auto_option: 'Automático (Recomendado)',
    voice_fallback_male_hint: 'No hay una voz masculina nativa instalada para este idioma en el dispositivo; usando tono más grave. Descarga voces masculinas en Ajustes de iOS → Accesibilidad → Contenido leído → Voces.',
    main_tab_bible: 'Biblia',
    main_tab_share: 'Compartir',
    share_selected_in_card: 'Compartir en Tarjeta',
    include_audio_hint: 'Genera un audio .wav narrado junto con tu tarjeta para compartir.',
    generate_with_audio_btn: 'Generar Imagen + Audio',
    downloading_voice_model: 'Preparando voz sin conexión ({pct}%)...',
    synthesizing_audio_msg: 'Generando narración de audio...',
    ready_to_share_title: 'Contenido Listo para Compartir',
    share_image_and_audio_btn: 'Compartir Imagen + Audio',
    share_audio_only_btn: 'Compartir Audio',
    download_audio_btn: 'Descargar Audio (.wav)',
    audio_generation_error: 'No se pudo generar el audio. Verifica tu conexión la primera vez o inténtalo de nuevo.',
    audio_shared_fallback_msg: '¡Audio .wav descargado e imagen compartida con Texto Alternativo y Pie!',
    highlight_yellow: 'Amarillo',
    highlight_green: 'Verde',
    highlight_pink: 'Rosa',
    highlight_blue: 'Azul',
    remove_highlight_btn: 'Quitar resaltado',
    copy_verses_btn: 'Copiar',
    share_verses_text_btn: 'Compartir',
    share_card_short_btn: 'Tarjeta',
    verses_copied_toast: '¡Versículos copiados!',
    dyslexia_ui_title: 'Modo Apto para Dislexia',
    dyslexia_ui_subtitle: 'Usa fuente Lexend, mayor espaciado entre letras/palabras y fondo crema suave.',
    voice_neural_male_auto: 'Masculina Neural — {model}',
    preview_tap_to_play_hint: 'Voz masculina lista — toca reproducir en la barra de audio de abajo.',
    preview_neural_offline_fallback: 'Conéctate una vez para descargar la voz masculina sin conexión; usando la voz del dispositivo por ahora.',
    voice_neural_male_badge: 'Usa voz masculina neural natural integrada (guardada sin conexión tras la primera reproducción).',
    share_image_only_btn: 'Compartir Imagen',
    ready_to_share_tip: 'El Texto Alternativo y el Pie se copian automáticamente para pegarlos en la app elegida. Si una app acepta un solo tipo de archivo a la vez, comparte Imagen y Audio por separado.',
    creating_video_msg: 'Creando video con audio...',
    share_video_btn: 'Compartir Video (Imagen + Audio)',
    download_video_btn: 'Descargar Video (.mp4)',
    video_shared_notice: '¡Video listo! Texto Alternativo y Pie copiados — pégalos en WhatsApp o en tu app.',
  },
};

const LOCALE_TABLES: Record<'en' | 'pt-BR' | 'es', Record<string, string>> = {
  en: { ...(enLocale as Record<string, string>), ...PWA_EXTRA_STRINGS.en },
  'pt-BR': {
    ...(ptBrLocale as Record<string, string>),
    ...PWA_EXTRA_STRINGS['pt-BR'],
  },
  es: { ...(esLocale as Record<string, string>), ...PWA_EXTRA_STRINGS.es },
};

export function resolveLocaleKey(lang: string): 'en' | 'pt-BR' | 'es' {
  const lower = lang.toLowerCase();
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('es')) return 'es';
  return 'pt-BR';
}

export function t(
  lang: UiLang | string,
  key: string,
  kwargs?: Record<string, string | number>,
): string {
  const code = resolveLocaleKey(lang);
  let template = LOCALE_TABLES[code]?.[key] ?? LOCALE_TABLES.en[key] ?? key;
  if (kwargs) {
    template = template.replace(/\{([^}]+)\}/g, (match, groupKey: string) =>
      groupKey in kwargs ? String(kwargs[groupKey]) : match,
    );
  }
  return template;
}

export function shortUiLangCode(lang: UiLang): string {
  if (lang.startsWith('English')) return 'EN-US';
  if (lang.startsWith('Español')) return 'ES-ES';
  return 'PT-BR';
}

export function generateTexts(
  lang: UiLang,
  verse: string,
  reference: string,
  customDescription?: string,
): { altText: string; caption: string } {
  const safeVerse = sanitizeText(verse, MAX_VERSE_CHARS);
  const safeReference = sanitizeText(reference, MAX_REFERENCE_CHARS);
  const cleanCustomDesc = customDescription
    ? sanitizeText(customDescription, MAX_CUSTOM_DESC_CHARS).trim()
    : '';
  const description =
    cleanCustomDesc.length > 0
      ? cleanCustomDesc
      : t(lang, 'default_description');

  const altText = t(lang, 'alt_text_template', {
    description,
    verse: safeVerse,
    reference: safeReference,
  });

  const caption = t(lang, 'caption_template', {
    verse: safeVerse,
    reference: safeReference,
  });

  return { altText, caption };
}
