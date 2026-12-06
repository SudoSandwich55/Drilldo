import { useViewerStore } from '@/stores/viewer'

const messages = {
  cs: {
    'nav.home': 'Domů',
    'nav.load': 'Načíst',
    'nav.explore': 'Procházet',
    'nav.test': 'Test',
    'nav.edit': 'Upravit',
    'nav.about': 'O aplikaci',
    'menu.language': 'Switch to English',
    'menu.theme': 'Přepnout světlý/tmavý režim',
    'menu.open': 'Menu',

    'title.home': 'Drilldo',
    'title.load': 'Drilldo | Načíst',
    'title.explore': 'Drilldo | Procházet',
    'title.test': 'Drilldo | Test',
    'title.edit': 'Drilldo | Upravit',
    'title.about': 'Drilldo | O aplikaci',

    'home.tagline': 'Procvičování testových otázek',
    'home.loadHeading': 'Vlastní otázky',
    'home.loadText': 'Nahrajte vlastní sadu otázek ve formátu JSON.',
    'home.loadButton': 'Načíst data',
    'home.exploreText': 'Projděte si otázky se zobrazenými správnými odpověďmi:',
    'home.exploreButton': 'Procházet otázky',
    'home.testText': 'Nebo se rovnou otestujte:',
    'home.testButton': 'Spustit test',

    'builtin.heading': 'Připravené sady',
    'stats.optional': 'Volitelně nahrajte dříve stažené statistiky',
    'stats.loadButton': 'Nahrát statistiky',

    'load.title': 'Nahrání otázek',
    'load.first':
      'Nahrajte soubor s otázkami. Uloží se mezi vaše sady a v menu nahoře mezi nimi můžete přepínat.',
    'load.button': 'Nahrát otázky',
    'load.invalid': 'Soubor není platný JSON.',
    'load.statsText':
      '(Volitelné) Můžete nahrát statistiky z dřívějška, aby test upřednostnil otázky, ve kterých chybujete.',
    'load.resetText': 'Pokud chcete smazat všechny otázky, klikněte sem:',
    'load.resetButton': 'Smazat otázky',

    'explore.title': 'Procházení otázek',

    'set.label': 'Sada otázek',
    'set.none': 'Vyberte sadu',
    'set.upload': 'Nahrát vlastní…',
    'set.full':
      'Sada „{new}“ se nevejde do úložiště. Pro uvolnění místa se smaže nejdéle nepoužitá sada „{old}“. Pokračovat?',
    'set.tooBig':
      'Sada „{new}“ je příliš velká na uložení. Lze ji používat, ale po přepnutí ji bude nutné nahrát znovu.',
    'set.missing': 'Sada „{name}“ už v prohlížeči není uložená. Nahrajte ji prosím znovu.',
    'source.label': 'Načtená sada:',
    'source.unknown': 'neznámý soubor',
    'source.count': 'otázek:',

    'test.setupTitle': 'Nastavení testu',
    'test.numQuestions': 'Počet otázek',
    'test.maxAnswers': 'Max. počet odpovědí u otázky (0 = všechny)',
    'test.weighted': 'Upřednostnit otázky, ve kterých chybuji',
    'test.start': 'Začít',
    'test.title': 'Test',

    'ctrl.previous': 'Předchozí',
    'ctrl.next': 'Další',
    'ctrl.position': 'Číslo otázky',
    'ctrl.results': 'Vyhodnotit',
    'ctrl.downloadStats': 'Stáhnout statistiky',

    'edit.title': 'Úprava sady otázek',
    'edit.note': 'Každou upravenou otázku nezapomeňte uložit, jinak se změny ztratí.',
    'edit.delete': 'Smazat otázku',
    'edit.download': 'Stáhnout otázky',
    'edit.add': 'Přidat otázku',

    'q.number': 'Číslo otázky',
    'q.titlePlaceholder': 'Text otázky',
    'q.uploadImage': 'Nahrát obrázek',
    'q.deleteImage': 'Smazat obrázek',
    'q.save': 'Uložit otázku',
    'q.addAnswer': 'Přidat odpověď',
    'a.placeholder': 'Text odpovědi',
    'a.correct': 'Správná',
    'a.delete': 'Smazat odpověď',

    'about.p1':
      'Experimentální testovací platforma, kterou vytvořili studenti Fakulty elektrotechniky a komunikačních technologií VUT v Brně.',
    'about.p2a': 'Stačí nahrát vlastní otázky ve formátu popsaném',
    'about.here': 'zde',
    'about.p2b': 'a procvičovat podle libosti.',
  },
  en: {
    'nav.home': 'Home',
    'nav.load': 'Load',
    'nav.explore': 'Explore',
    'nav.test': 'Test',
    'nav.edit': 'Edit',
    'nav.about': 'About',
    'menu.language': 'Přepnout do češtiny',
    'menu.theme': 'Toggle light/dark mode',
    'menu.open': 'Menu',

    'title.home': 'Drilldo',
    'title.load': 'Drilldo | Load',
    'title.explore': 'Drilldo | Explore',
    'title.test': 'Drilldo | Test',
    'title.edit': 'Drilldo | Edit',
    'title.about': 'Drilldo | About',

    'home.tagline': 'Question set drill app',
    'home.loadHeading': 'Your own questions',
    'home.loadText': 'Upload your own question set in JSON format.',
    'home.loadButton': 'Load data',
    'home.exploreText': 'Explore questions to revise your knowledge:',
    'home.exploreButton': 'Explore questions',
    'home.testText': 'Or you can start testing right away:',
    'home.testButton': 'Start testing',

    'builtin.heading': 'Pre-made question sets',
    'stats.optional': 'Optionally load test statistics that you downloaded earlier',
    'stats.loadButton': 'Load statistics',

    'load.title': 'Uploading your test data',
    'load.first':
      'Upload a question file. It is added to your sets and you can switch between them in the menu at the top.',
    'load.button': 'Load questions',
    'load.invalid': 'The file is not valid JSON.',
    'load.statsText':
      '(Optional) You can also upload statistics from a prior session to allow question shuffle to prefer questions where you make mistakes.',
    'load.resetText': 'If you want to clear all questions, click this button:',
    'load.resetButton': 'Reset questions',

    'explore.title': 'Explore questions',

    'set.label': 'Question set',
    'set.none': 'Choose a set',
    'set.upload': 'Upload your own…',
    'set.full':
      'The set "{new}" does not fit into storage. To free up space, the least recently used set "{old}" will be deleted. Continue?',
    'set.tooBig':
      'The set "{new}" is too large to store. You can use it now, but after switching you will need to upload it again.',
    'set.missing': 'The set "{name}" is no longer stored in this browser. Please upload it again.',
    'source.label': 'Loaded set:',
    'source.unknown': 'unknown file',
    'source.count': 'questions:',

    'test.setupTitle': 'Create your own test',
    'test.numQuestions': 'Number of questions',
    'test.maxAnswers': 'Max answers shown per question (0 = all)',
    'test.weighted': 'Prefer questions where I make mistakes',
    'test.start': 'Start',
    'test.title': 'Testing your knowledge',

    'ctrl.previous': 'Previous',
    'ctrl.next': 'Next',
    'ctrl.position': 'Question number',
    'ctrl.results': 'Results',
    'ctrl.downloadStats': 'Download stats',

    'edit.title': 'Edit question sets',
    'edit.note': 'Remember to save each question you modify or your changes will be lost.',
    'edit.delete': 'Delete question',
    'edit.download': 'Download questions',
    'edit.add': 'Add question',

    'q.number': 'Question number',
    'q.titlePlaceholder': 'Question title',
    'q.uploadImage': 'Upload image',
    'q.deleteImage': 'Delete image',
    'q.save': 'Save question',
    'q.addAnswer': 'Add answer',
    'a.placeholder': 'Answer text',
    'a.correct': 'Correct',
    'a.delete': 'Delete answer',

    'about.p1':
      'This is an experimental testing platform made by Brno University of Technology students from the Faculty of Electrical Engineering and Communications.',
    'about.p2a': 'Simply upload your questions in the format shown',
    'about.here': 'here',
    'about.p2b': "and test to your heart's content.",
  },
}

// reactive: reads store.locale during render
export function t(key) {
  return messages[useViewerStore().locale]?.[key] ?? key
}

if (import.meta.env.DEV) {
  const keys = (l) => Object.keys(messages[l]).sort().join()
  console.assert(keys('cs') === keys('en'), 'i18n: cs and en keys differ')
}
