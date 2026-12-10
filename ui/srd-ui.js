/* =========================================================
   Chronica — SRD 5.2 reference, game table and dice
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  const SCHOOLS = {
    abjuration: 'Ограждение',
    conjuration: 'Вызов',
    divination: 'Прорицание',
    enchantment: 'Очарование',
    evocation: 'Воплощение',
    illusion: 'Иллюзия',
    necromancy: 'Некромантия',
    transmutation: 'Преобразование'
  };
  const CATS = [
    { id: 'rules', label: 'Правила', icon: 'i-book' },
    { id: 'spells', label: 'Заклинания', icon: 'i-spell-evocation' },
    { id: 'monsters', label: 'Бестиарий', icon: 'i-shield' },
    { id: 'classes', label: 'Классы', icon: 'i-users' },
    { id: 'species', label: 'Народы', icon: 'i-race' },
    { id: 'backgrounds', label: 'Предыстории', icon: 'i-book' },
    { id: 'feats', label: 'Черты', icon: 'i-feather' }
  ];
  const CLASS_RU = {
    barbarian: 'Варвар', bard: 'Бард', cleric: 'Жрец', druid: 'Друид',
    fighter: 'Воин', monk: 'Монах', paladin: 'Паладин', ranger: 'Следопыт',
    rogue: 'Плут', sorcerer: 'Чародей', warlock: 'Колдун', wizard: 'Волшебник'
  };

  const SRD_EXTRA = {
    backgrounds: [
      {
        id: 'background_criminal', name: 'Преступник',
        text: '<p>Вы выживали в тени закона: воровством, взломом, контрабандой или иным ремеслом, которое не любят обсуждать вслух. Улицы научили вас замечать охрану, пути отхода и цену молчания.</p>',
        skills: 'Ловкость рук, Скрытность', languages: '',
        equipment: 'Ломик, тёмная одежда, набор для взлома, 15 зм',
        featureTitle: 'Криминальный контакт',
        featureText: '<p>У вас есть надёжный контакт в преступном мире. Он может подсказать, кто держит район, где сбыть добычу и кого лучше не спрашивать о прошлом.</p>'
      },
      {
        id: 'background_sage', name: 'Мудрец',
        text: '<p>Вы провели годы над книгами, картами и древними текстами. Вас интересует не власть, а ответы: кто построил эти руины, что означает знак на обороте страницы и почему старая легенда повторяется в трёх землях.</p>',
        skills: 'Магия, История', languages: 'Два языка на выбор',
        equipment: 'Чернильница, перо, нож для бумаги, письмо от коллеги, 10 зм',
        featureTitle: 'Исследователь',
        featureText: '<p>Если вы не знаете ответа, то знаете, где его искать. Вы можете вспомнить нужный архив, библиотеку или специалиста, если вопрос относится к вашей области знаний.</p>'
      },
      {
        id: 'background_soldier', name: 'Солдат',
        text: '<p>Вы знаете, как выглядит строй, как звучит приказ и как быстро заканчивается тишина перед атакой. Война дала вам дисциплину, товарищей и привычку проверять оружие перед сном.</p>',
        skills: 'Атлетика, Запугивание', languages: '',
        equipment: 'Кинжал, старый мундир, игральные кости, 10 зм',
        featureTitle: 'Воинское звание',
        featureText: '<p>У вас есть звание и репутация в армии или отряде. Солдаты, которые признают вашу власть, могут предоставить ночлег, транспорт или доступ к командованию.</p>'
      }
    ],
    feats: [
      {
        id: 'feat_alert', name: 'Внимательный', prereq: 'Нет',
        text: '<p>Вы всегда настороже. Добавляйте бонус владения к броскам инициативы. Сразу после броска инициативы вы можете обменяться результатами с одним согласным союзником, если он ещё не ходил в этом раунде.</p>'
      },
      {
        id: 'feat_magic_initiate', name: 'Посвящённый в магию', prereq: 'Нет',
        text: '<p>Выберите список заклинаний: жреца, друида или волшебника. Вы узнаёте два заговора и одно заклинание 1-го уровня из этого списка. Заклинание 1-го уровня можно наложить без ячейки один раз, затем — после длинного отдыха. Базовая характеристика — Интеллект, Мудрость или Харизма (на ваш выбор).</p>'
      },
      {
        id: 'feat_savage_attacker', name: 'Свирепый атакующий', prereq: 'Нет',
        text: '<p>Один раз в свой ход, когда вы попадаете по цели оружием, вы можете бросить кости урона дважды и выбрать лучший результат.</p>'
      },
      {
        id: 'feat_skilled', name: 'Умелый', prereq: 'Нет',
        text: '<p>Вы получаете владение любыми тремя навыками или инструментами на свой выбор. Можно выбрать один и тот же вид дважды, если это разные навыки или инструменты.</p>'
      },
      {
        id: 'feat_asi', name: 'Улучшение характеристик', prereq: 'Уровень 4+',
        text: '<p>Увеличьте одну характеристику на 2 или две характеристики на 1. Значение характеристики не может превысить 20. Эта черта заменяет обычное повышение характеристик при получении уровня.</p>'
      }
    ],
    rules: [
      {
        id: 'rule_d20', name: 'Проверки d20', kicker: 'Основа',
        text: '<p>Проверка — это d20 плюс модификатор характеристики, а иногда и бонус владения. Мастер сравнивает результат со сложностью (Сл). Если результат равен Сл или выше — успех.</p><p>Атака сравнивается с Классом Доспеха (КД), спасбросок — со Сл эффекта. Натуральная 20 на атаке — критическое попадание, натуральная 1 — автоматический промах.</p>'
      },
      {
        id: 'rule_advantage', name: 'Преимущество и помеха', kicker: 'Основа',
        text: '<p>Преимущество: бросьте два d20 и возьмите лучший результат. Помеха: бросьте два d20 и возьмите худший. Преимущество и помеха не складываются: если есть и то и другое — бросайте один d20.</p>'
      },
      {
        id: 'rule_proficiency', name: 'Владение и бонус', kicker: 'Основа',
        text: '<p>Бонус владения зависит от уровня: +2 на 1–4, +3 на 5–8, +4 на 9–12, +5 на 13–16, +6 на 17–20. Его добавляют к проверкам навыков, спасброскам и атакам, которыми персонаж владеет.</p>'
      },
      {
        id: 'rule_actions', name: 'Действия в бою', kicker: 'Бой',
        text: '<p>В свой ход можно совершить одно действие, одно бонусное действие (если есть чем), переместиться и бесплатно взаимодействовать с одним предметом. Реакция расходуется вне своего хода.</p><p>Основные действия: Атака, Рывок, Отход, Уклонение, Помощь, Поиск, Подготовка, Использование предмета, Захват, Толчок.</p>'
      },
      {
        id: 'rule_bonus', name: 'Бонусное действие и реакция', kicker: 'Бой',
        text: '<p>Бонусное действие доступно только по способности, заклинанию или особенности. Реакция — ответ на конкретный триггер: провоцированную атаку, падение, заклинание. Одна реакция до начала вашего следующего хода.</p>'
      },
      {
        id: 'rule_movement', name: 'Движение и укрытие', kicker: 'Бой',
        text: '<p>Скорость показывает, сколько футов можно пройти за ход. Труднопроходимая местность стоит вдвое. Укрытие на половину даёт +2 к КД и спасброскам Ловкости, на три четверти — +5, полное укрытие нельзя выбрать целью.</p>'
      },
      {
        id: 'rule_conditions', name: 'Состояния', kicker: 'Бой',
        text: '<p>Состояния меняют проверки, атаки и движение: ослеплённый, очарованный, оглохший, испуганный, схваченный, недееспособный, невидимый, парализованный, окаменевший, отравленный, сбитый с ног, схваченный, ошеломлённый, без сознания.</p><p>Конкретные эффекты смотрите в книге правил SRD; вкратце — состояние всегда уточняет, что именно нельзя делать и какие броски получают преимущество или помеху.</p>'
      },
      {
        id: 'rule_rest', name: 'Короткий и длинный отдых', kicker: 'Отдых',
        text: '<p>Короткий отдых — не менее часа: можно потратить Кости хитов, чтобы восстановить хиты, и получить ресурсы, которые восстанавливаются на коротком отдыхе. Длинный отдых — не менее восьми часов: восстанавливаются все хиты и большинство ресурсов, включая ячейки заклинаний.</p>'
      },
      {
        id: 'rule_death', name: 'Смерть и спасброски', kicker: 'Бой',
        text: '<p>На 0 хитов персонаж падает без сознания и начинает делать спасброски от смерти. Три успеха — стабилизация, три провала — смерть. Урон по лежащему без сознания считается провалом (критическое попадание — двумя).</p>'
      },
      {
        id: 'rule_magic', name: 'Заклинания и концентрация', kicker: 'Магия',
        text: '<p>Заклинание требует ячейку, время накладывания, дистанцию, компоненты и длительность. Концентрация удерживает эффект: при получении урона нужен спасбросок Телосложения со Сл 10 или половина урона (что выше).</p>'
      },
      {
        id: 'rule_opportunity', name: 'Провоцированные атаки', kicker: 'Бой',
        text: '<p>Когда существо покидает досягаемость противника, тот может реакцией совершить одну рукопашную атаку. Отход и некоторые заклинания позволяют уйти без провокации.</p>'
      },
      {
        id: 'rule_grapple', name: 'Захват и толчок', kicker: 'Бой',
        text: '<p>Захват и толчок — особые атаки: проверка Атлетики против Атлетики или Акробатики цели. Захват снижает скорость цели до 0, толчок сбивает с ног или отталкивает на 5 футов.</p>'
      },
      {
        id: 'rule_initiative', name: 'Инициатива', kicker: 'Бой',
        text: '<p>В начале боя все бросают d20 + модификатор Ловкости. Порядок хода — от большего к меньшему. При равенстве решает Мастер или сравниваются модификаторы Ловкости.</p>'
      },
      {
        id: 'rule_dc', name: 'Сложность проверок', kicker: 'Мастеру',
        text: '<p>Ориентиры: очень легко — 5, легко — 10, средне — 15, сложно — 20, очень сложно — 25, почти невозможно — 30. Не просите бросок, если успех очевиден или провал неинтересен.</p>'
      },
      {
        id: 'rule_equipment', name: 'Снаряжение и монеты', kicker: 'Снаряжение',
        text: '<p>Монеты: 1 пм = 10 зм = 100 см = 1000 мм. Обычное оружие: кинжал 1d4, короткий меч 1d6, длинный меч 1d8 (1d10 двумя руками), боевой топор 1d8, короткий лук 1d6, длинный лук 1d8, арбалет 1d8. Лёгкая броня: 11–12 + Лов, средняя: 13–14 + Лов (макс. 2), тяжёлая: 16–18 без бонуса Лов.</p><p>Щит даёт +2 КД. Набор путешественника, верёвка, факелы, паёк и зелья лечения — базовый минимум отряда.</p>'
      },
      {
        id: 'rule_discord', name: 'Игра по Discord', kicker: 'За столом',
        text: '<p>1. Каждый создаёт лист в «НРИ → Игровой стол» и нажимает «Поделиться».</p><p>2. Код персонажа отправляется в Discord; друг вставляет его в «Импорт персонажа».</p><p>3. Мастер включает режим «Мастер», загружает карту и добавляет монстров из бестиария.</p><p>4. Игроки видят общий стол, своих союзников, монеты, предметы и заклинания.</p><p>5. Броски кубиков и сообщения попадают в чат стола; результат можно продублировать в Discord.</p>'
      },
      {
        id: 'rule_table', name: 'Общий стол и роли', kicker: 'За столом',
        text: '<p>Режим «Игрок» показывает персонажей, союзников, монеты, предметы и заклинания. Режим «Мастер» дополнительно показывает монстров и позволяет загружать карту.</p><p>Сейчас стол локальный: данные хранятся в летописи и переносятся кодом персонажа. Сетевой сервер для онлайна появится позже; структура стола уже хранит профиль, роли, карту и чат.</p>'
      }
    ]
  };

  SRD_EXTRA.backgrounds.push(
    {
      id: 'background_folk_hero', name: 'Народный герой',
      text: '<p>Вы вышли из простого народа и однажды сделали то, о чём до сих пор рассказывают у костра. Для соседей вы не титул и не имя, а поступок.</p>',
      skills: 'Уход за животными, Выживание', languages: '',
      equipment: 'Ремесленные инструменты, лопата, набор путешественника, 10 зм',
      featureTitle: 'Гостеприимство простолюдинов',
      featureText: '<p>Простые люди рады дать вам кров и еду, если вы не угрожаете им и не требуете слишком многого. Они могут укрыть вас от закона или рассказать, что происходит в округе.</p>'
    },
    {
      id: 'background_noble', name: 'Дворянин',
      text: '<p>Вы выросли среди титулов, обязательств и чужих ожиданий. Вам знакомы придворный этикет, старые союзы и цена одного неверного слова.</p>',
      skills: 'История, Убеждение', languages: 'Один язык на выбор',
      equipment: 'Игральный набор, знак рода, дорогая одежда, 25 зм',
      featureTitle: 'Положение привилегированного',
      featureText: '<p>Вас принимают в высшем обществе. Вы можете получить аудиенцию, доступ к двору или приглашение на приём, если находитесь в месте, где ваш титул что-то значит.</p>'
    },
    {
      id: 'background_urchin', name: 'Беспризорник',
      text: '<p>Улица была вашим домом, крыши — дорогами, а чужие кошельки — учебниками. Вы знаете, где переночевать, кого не стоит спрашивать и как исчезнуть в толпе.</p>',
      skills: 'Ловкость рук, Скрытность', languages: '',
      equipment: 'Кинжал, карта города, мышь или другой маленький спутник, 10 зм',
      featureTitle: 'Городские тайны',
      featureText: '<p>Вы знаете потайные ходы и закоулки городов. В городе вы можете перемещаться между двумя точками скрытно вдвое быстрее обычного.</p>'
    },
    {
      id: 'background_hermit', name: 'Отшельник',
      text: '<p>Вы искали тишину и нашли нечто большее: ответ, видение или истину, которая не отпускает. Теперь вы вернулись к людям, потому что молчать больше нельзя.</p>',
      skills: 'Медицина, Религия', languages: 'Один язык на выбор',
      equipment: 'Травяной набор, молитвенник, зимняя одежда, 5 зм',
      featureTitle: 'Открытие',
      featureText: '<p>В уединении вы узнали важную тайну — о мире, боге, древнем народе или себе. Мастер и вы решаете, насколько она опасна и кто ещё её ищет.</p>'
    },
    {
      id: 'background_entertainer', name: 'Артист',
      text: '<p>Вы живёте аплодисментами и умеете превратить скучную таверну в сцену. За кулисами вы слышите больше, чем следует, и запоминаете лица лучше, чем имена.</p>',
      skills: 'Акробатика, Выступление', languages: '',
      equipment: 'Музыкальный инструмент, костюм, гримёрный набор, 15 зм',
      featureTitle: 'Всеобщая любовь',
      featureText: '<p>Вы можете найти ночлег и пропитание в обмен на выступление. В городе, где вас знают, вас скорее примут и охотнее пустят за кулисы.</p>'
    },
    {
      id: 'background_guild_artisan', name: 'Ремесленник гильдии',
      text: '<p>Вы обучены ремеслу, знаете цену хорошей работе и умеете говорить с теми, кто держит рынок. Гильдия дала вам инструменты, связи и обязательства.</p>',
      skills: 'Проницательность, Убеждение', languages: 'Один язык на выбор',
      equipment: 'Ремесленные инструменты, рекомендательное письмо, дорожная одежда, 15 зм',
      featureTitle: 'Членство в гильдии',
      featureText: '<p>Гильдия признаёт вас своим. Вы можете получить жильё и помощь в городе, где есть отделение, а также доступ к мастерам и торговым слухам.</p>'
    },
    {
      id: 'background_outlander', name: 'Чужеземец',
      text: '<p>Вы выросли за стенами городов, где дорогу находят по звёздам, а погоду читают по запаху. В городе вам тесно, но вы редко теряетесь.</p>',
      skills: 'Атлетика, Выживание', languages: 'Один язык на выбор',
      equipment: 'Посох, охотничий капкан, шкура животного, 10 зм',
      featureTitle: 'Странник',
      featureText: '<p>Вы безошибочно находите еду и воду для себя и ещё пяти человек в дикой местности, если они есть. Вы также помните географию родных земель.</p>'
    },
    {
      id: 'background_sailor', name: 'Моряк',
      text: '<p>Вы знаете, как звучит натянутый канат и чем пахнет шторм. Море научило вас терпению, ругани и тому, что команда важнее капитана.</p>',
      skills: 'Атлетика, Восприятие', languages: '',
      equipment: 'Кинжал, верёвка, масляная куртка, 10 зм',
      featureTitle: 'Проход на корабле',
      featureText: '<p>Вы можете договориться о бесплатном проезде на корабле для себя и товарищей в обмен на работу. Капитан не станет рисковать командой ради вас, но место на палубе найдётся.</p>'
    },
    {
      id: 'background_charlatan', name: 'Шарлатан',
      text: '<p>Вы умеете быть тем, кем нужно, и говорить с той уверенностью, которая не требует доказательств. У вас есть документы на любое имя и план на любой провал.</p>',
      skills: 'Обман, Ловкость рук', languages: '',
      equipment: 'Набор для грима, фальшивые документы, дорогая одежда, 15 зм',
      featureTitle: 'Фальшивая личность',
      featureText: '<p>Вы создали вторую личность с документами и связями. Вы можете выдавать себя за неё в городе, где вас не знают, и получать доступ к тому, что нужно.</p>'
    }
  );

  SRD_EXTRA.feats.push(
    { id: 'feat_actor', name: 'Актёр', prereq: 'Харизма 13+', text: '<p>Вы получаете +1 к Харизме. Вы можете имитировать речь и звуки других существ, а при проверках Обмана или Выступления, выдавая себя за другого, получаете преимущество.</p>' },
    { id: 'feat_athlete', name: 'Атлет', prereq: 'Сила или Ловкость 13+', text: '<p>Вы получаете +1 к Силе или Ловкости. Вы можете лазать и плавать без штрафа, вставать с земли за 5 футов движения и прыгать с разбега на 5 футов дальше.</p>' },
    { id: 'feat_charger', name: 'Нападающий', prereq: 'Нет', text: '<p>Если в свой ход вы совершаете Рывок, то бонусным действием можете совершить одну рукопашную атаку или толчок. Если вы переместились минимум на 10 футов, добавьте +5 к урону или оттолкните цель на 10 футов.</p>' },
    { id: 'feat_crossbow_expert', name: 'Эксперт по арбалетам', prereq: 'Нет', text: '<p>Вы игнорируете свойство «перезарядка» у арбалетов, не получаете помеху в ближнем бою и можете бонусным действием выстрелить из ручного арбалета после атаки одним оружием.</p>' },
    { id: 'feat_defensive_duelist', name: 'Оборонительный дуэлянт', prereq: 'Ловкость 13+', text: '<p>Если вы держите фехтовальное оружие, то реакцией можете добавить бонус владения к КД против одной рукопашной атаки.</p>' },
    { id: 'feat_dual_wielder', name: 'Мастер двух оружий', prereq: 'Нет', text: '<p>Вы получаете +1 к КД, когда держите по оружию в каждой руке. Вы можете сражаться двумя оружиями, даже если они не лёгкие, и доставать или убирать два оружия одним действием.</p>' },
    { id: 'feat_gwm', name: 'Мастер большого оружия', prereq: 'Нет', text: '<p>Когда вы попадаете или убиваете цель большим оружием, можете бонусным действием совершить ещё одну атаку. Перед атакой можно принять -5 к броску и получить +10 к урону.</p>' },
    { id: 'feat_inspiring', name: 'Вдохновляющий лидер', prereq: 'Харизма 13+', text: '<p>После 10-минутной речи вы даёте до шести союзникам временные хиты, равные вашему уровню + модификатор Харизмы. Эффект обновляется после короткого или длинного отдыха.</p>' },
    { id: 'feat_lucky', name: 'Везунчик', prereq: 'Нет', text: '<p>У вас есть 3 очка удачи. Вы можете потратить одно, чтобы перебросить d20 при атаке, проверке или спасброске, либо заставить противника перебросить атаку по вам. Очки восстанавливаются после длинного отдыха.</p>' },
    { id: 'feat_mage_slayer', name: 'Убийца магов', prereq: 'Нет', text: '<p>Когда существо в пределах 5 футов накладывает заклинание, вы можете реакцией совершить рукопашную атаку. Вы получаете преимущество на спасброски от заклинаний и можете попытаться прервать концентрацию при попадании.</p>' },
    { id: 'feat_mobile', name: 'Подвижный', prereq: 'Нет', text: '<p>Ваша скорость увеличивается на 10 футов. Рывок не стоит дополнительного движения по труднопроходимой местности, а рукопашная атака по существу не провоцирует от него атаку.</p>' },
    { id: 'feat_mounted', name: 'Всадник', prereq: 'Нет', text: '<p>Вы получаете преимущество на атаки по существам меньше вашего скакуна, можете перенаправлять атаки по скакуну на себя и даёте скакуну уклонение от эффектов Ловкости.</p>' },
    { id: 'feat_observant', name: 'Наблюдательный', prereq: 'Интеллект или Мудрость 13+', text: '<p>Вы получаете +1 к Интеллекту или Мудрости, умеете читать по губам и получаете +5 к пассивной Внимательности и Расследованию.</p>' },
    { id: 'feat_polearm', name: 'Мастер древкового оружия', prereq: 'Нет', text: '<p>Бонусным действием вы можете ударить вторым концом древкового оружия. Когда существо входит в вашу досягаемость, вы можете реакцией совершить по нему атаку.</p>' },
    { id: 'feat_resilient', name: 'Устойчивый', prereq: 'Нет', text: '<p>Выберите характеристику. Она увеличивается на 1, и вы получаете владение спасбросками этой характеристики.</p>' },
    { id: 'feat_sentinel', name: 'Страж', prereq: 'Нет', text: '<p>Когда существо в пределах 5 футов атакует вашего союзника, вы можете реакцией атаковать его. Ваши провоцированные атаки останавливают движение цели, даже если она Отходит.</p>' },
    { id: 'feat_sharpshooter', name: 'Снайпер', prereq: 'Нет', text: '<p>Вы не получаете помеху на дальние атаки и игнорируете укрытие на половину и три четверти. Перед атакой можно принять -5 к броску и получить +10 к урону.</p>' },
    { id: 'feat_tough', name: 'Крепкий', prereq: 'Нет', text: '<p>Ваш максимум хитов увеличивается на 2 за каждый уровень. При повышении уровня добавляйте ещё 2 хита.</p>' },
    { id: 'feat_war_caster', name: 'Военный заклинатель', prereq: 'Нет', text: '<p>Вы получаете преимущество на спасброски для концентрации, можете выполнять соматические компоненты с оружием и щитом и реакцией накладывать заклинание вместо провоцированной атаки.</p>' },
    { id: 'feat_ritual_caster', name: 'Ритуальный заклинатель', prereq: 'Интеллект или Мудрость 13+', text: '<p>Вы получаете книгу ритуалов с двумя заклинаниями 1-го уровня с ритуалом. Вы можете записывать новые ритуальные заклинания и накладывать их как ритуалы.</p>' },
    { id: 'feat_tavern_brawler', name: 'Драчун из таверны', prereq: 'Нет', text: '<p>Вы получаете +1 к Силе или Телосложению. Ваши безоружные удары наносят 1d4, вы владеете импровизированным оружием и можете бонусным действием попытаться схватить цель после попадания.</p>' }
  );

  function allItems(cat) {
    const base = (MF.SRD && MF.SRD[cat]) || [];
    const extra = SRD_EXTRA[cat] || [];
    const seen = {};
    return base.concat(extra).filter(function (item) {
      if (!item || !item.id || seen[item.id]) return false;
      seen[item.id] = true;
      return true;
    });
  }

  function ui() { return MF.state.ui = MF.state.ui || {}; }
  function data() { return MF.state.data || {}; }
  function sheets() { return data().dndSheets || []; }

  MF.loadSrd = function () {
    if (MF.SRD) return Promise.resolve(MF.SRD);
    if (MF.state.srdLoading) return MF.state.srdLoading;
    MF.state.srdLoading = new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = 'srd.js';
      script.async = true;
      script.onload = function () {
        if (MF.SRD) {
          MF.state.srdError = '';
          resolve(MF.SRD);
        } else {
          reject(new Error('SRD data is empty'));
        }
      };
      script.onerror = function () { reject(new Error('SRD data failed to load')); };
      document.head.appendChild(script);
    }).catch(function (error) {
      MF.state.srdError = error && error.message ? error.message : 'SRD data failed to load';
      throw error;
    });
    return MF.state.srdLoading;
  };

  function classLabel(slug) {
    const found = (MF.SRD && MF.SRD.classes || []).find(function (entry) {
      return entry.id === 'class_' + slug;
    });
    return found ? found.name : (CLASS_RU[slug] || slug);
  }

  function itemTitle(item) { return item.name || 'Без названия'; }

  function spellMeta(item) {
    const bits = [item.levelLabel || SCHOOLS[item.school] || item.school];
    if (item.ritual) bits.push('ритуал');
    if (item.concentration) bits.push('концентрация');
    return bits.join(' · ');
  }

  function iconFor(cat, item) {
    if (cat === 'spells') return item.icon || 'i-spell-evocation';
    if (cat === 'monsters') return 'i-spell-necromancy';
    if (cat === 'classes') return 'i-users';
    if (cat === 'species') return 'i-race';
    if (cat === 'backgrounds') return 'i-book';
    if (cat === 'rules') return 'i-book';
    return 'i-feather';
  }

  function filteredItems(cat) {
    const state = ui();
    const all = allItems(cat);
    const query = String(state.srdQuery || '').trim().toLowerCase();
    return all.filter(function (item) {
      if (cat === 'spells') {
        if (state.srdLevel && state.srdLevel !== 'all' && String(item.level) !== String(state.srdLevel)) return false;
        if (state.srdSchool && state.srdSchool !== 'all' && item.school !== state.srdSchool) return false;
        if (state.srdClass && state.srdClass !== 'all' && (!item.classes || item.classes.indexOf(state.srdClass) === -1)) return false;
      }
      if (!query) return true;
      const hay = [item.name, item.type, item.levelLabel, item.cr, item.schoolRu, item.kicker, item.prereq].filter(Boolean).join(' ').toLowerCase();
      return hay.indexOf(query) !== -1;
    }).sort(function (a, b) {
      if (cat === 'spells' && a.level !== b.level) return a.level - b.level;
      return String(a.name).localeCompare(String(b.name), 'ru');
    });
  }

  function metaFor(cat, item) {
    if (cat === 'spells') return spellMeta(item);
    if (cat === 'monsters') return [item.type, item.cr ? 'CR ' + item.cr : ''].filter(Boolean).join(' · ');
    if (cat === 'classes') return [item.hit, item.saves].filter(Boolean).join(' · ');
    if (cat === 'species') return (item.sections || []).length ? (item.sections[0].title || '') : '';
    if (cat === 'backgrounds') return item.skills || '';
    if (cat === 'rules') return item.kicker || '';
    return item.prereq || '';
  }

  function abilityGrid(monster) {
    const labels = { str: 'СИЛ', dex: 'ЛОВ', con: 'ТЕЛ', int: 'ИНТ', wis: 'МДР', cha: 'ХАР' };
    return '<div class="srd-abilities">' + Object.keys(labels).map(function (key) {
      const score = (monster.abilities || {})[key] || 10;
      return '<span><b>' + labels[key] + '</b><strong>' + score + '</strong><small>' + MF.dndModifier(score) + '</small></span>';
    }).join('') + '</div>';
  }

  function detailFor(cat, item) {
    if (!item) return '<div class="srd-detail-empty">' + MF.icon('i-book') + '<p>Выберите запись в списке.</p></div>';
    let html = '<header class="srd-detail-head"><span class="srd-icon srd-icon--detail">' + MF.icon(iconFor(cat, item)) + '</span>' +
      '<div><h2>' + MF.esc(itemTitle(item)) + '</h2><p>' + MF.esc(metaFor(cat, item)) + '</p></div></header>';

    if (cat === 'spells') {
      const chips = [
        ['Время', item.casting], ['Дистанция', item.range], ['Компоненты', item.components], ['Длительность', item.duration]
      ].filter(function (row) { return row[1]; }).map(function (row) {
        return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
      }).join('');
      html += '<div class="srd-meta">' + chips + '</div>';
      if (item.classes && item.classes.length) {
        html += '<div class="srd-classes">' + item.classes.map(function (slug) {
          return '<span class="badge">' + MF.esc(classLabel(slug)) + '</span>';
        }).join('') + '</div>';
      }
      html += '<div class="srd-body">' + (item.textHtml || '') + '</div>';
      if (item.higherHtml) html += '<div class="srd-body srd-higher"><h3>На более высоких уровнях</h3>' + item.higherHtml + '</div>';
      if (sheets().length) {
        html += '<div class="srd-add-row"><label class="field-label" for="srdSpellSheet">Добавить в лист</label>' +
          '<select class="select-compact" id="srdSpellSheet"><option value="">Выберите лист…</option>' +
          sheets().map(function (sheet) { return '<option value="' + MF.esc(sheet.id) + '">' + MF.esc(sheet.name) + '</option>'; }).join('') +
          '</select><button class="btn btn-soft btn-sm" type="button" data-rpg-add-spell="' + MF.esc(item.id) + '">' + MF.icon('i-plus') + 'В лист</button></div>';
      }
    } else if (cat === 'monsters') {
      html += '<div class="srd-statline">' +
        '<span><b>КД</b>' + MF.esc(item.ac || '—') + '</span>' +
        '<span><b>Хиты</b>' + MF.esc(item.hp || '—') + '</span>' +
        '<span><b>Скорость</b>' + MF.esc(item.speed || '—') + '</span>' +
        '<span><b>CR</b>' + MF.esc(item.cr || '—') + '</span></div>' + abilityGrid(item);
      const extra = [['Навыки', item.skills], ['Чувства', item.senses], ['Языки', item.languages]].filter(function (row) { return row[1]; });
      if (extra.length) html += '<div class="srd-meta">' + extra.map(function (row) {
        return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
      }).join('') + '</div>';
      html += (item.sections || []).map(function (section) {
        return '<section class="srd-body"><h3>' + MF.esc(section.title) + '</h3>' + section.text + '</section>';
      }).join('');
      if (table().role === 'gm') {
        html += '<div class="srd-add-row"><button class="btn btn-soft btn-sm" type="button" data-rpg-add-monster="' + MF.esc(item.id) + '">' + MF.icon('i-plus') + 'На стол мастера</button></div>';
      }
    } else if (cat === 'classes') {
      html += '<div class="srd-meta">' +
        [['Кость хитов', item.hit], ['Спасброски', item.saves], ['Броня', item.armor], ['Оружие', item.weapons], ['Инструменты', item.tools], ['Навыки', item.skills]]
          .filter(function (row) { return row[1]; }).map(function (row) {
            return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
          }).join('') + '</div>';
      html += (item.sections || []).map(function (section) {
        return '<section class="srd-body"><h3>' + MF.esc(section.title) + '</h3>' + section.text + '</section>';
      }).join('');
    } else if (cat === 'species') {
      if (item.intro) html += '<div class="srd-body">' + MF.esc(item.intro) + '</div>';
      html += (item.sections || []).map(function (section) {
        return '<section class="srd-body"><h3>' + MF.esc(section.title) + '</h3>' + section.text + '</section>';
      }).join('');
    } else if (cat === 'backgrounds') {
      html += '<div class="srd-meta">' +
        [['Навыки', item.skills], ['Языки', item.languages], ['Снаряжение', item.equipment]]
          .filter(function (row) { return row[1]; }).map(function (row) {
            return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
          }).join('') + '</div>';
      html += '<div class="srd-body">' + (item.text || '') + '</div>';
      if (item.featureTitle) html += '<section class="srd-body"><h3>' + MF.esc(item.featureTitle) + '</h3>' + (item.featureText || '') + '</section>';
    } else if (cat === 'rules') {
      html += '<div class="srd-body">' + (item.text || '') + '</div>';
    } else {
      if (item.prereq) html += '<div class="srd-meta"><span><b>Требование</b>' + MF.esc(item.prereq) + '</span></div>';
      html += '<div class="srd-body">' + (item.text || '') + '</div>';
    }
    return html;
  }

  MF.renderSrdCompendium = function () {
    if (MF.state.srdError) {
      return '<div class="rpg-section srd-shell"><div class="srd-loading">' + MF.icon('i-alert') +
        '<p>Не удалось загрузить справочник SRD.</p><button class="btn btn-soft btn-sm" data-rpg-retry-srd>Повторить</button></div></div>';
    }
    if (!MF.SRD) {
      MF.loadSrd().then(function () {
        if (MF.state.page === 'rpg' && MF.state.ui.rpgTab === 'compendium') MF.renderCurrentPage({ keepScroll: true });
      }).catch(function () {});
      return '<div class="rpg-section srd-shell"><div class="srd-loading">' + MF.icon('i-hourglass') +
        '<p>Загружаем справочник SRD 5.2…</p><small>Это может занять секунду.</small></div></div>';
    }

    const state = ui();
    if (!state.srdCategory) state.srdCategory = 'spells';
    if (!state.srdLevel) state.srdLevel = 'all';
    if (!state.srdSchool) state.srdSchool = 'all';
    if (!state.srdClass) state.srdClass = 'all';
    if (!state.srdLimit) state.srdLimit = 60;
    const cat = state.srdCategory || 'spells';
    const items = filteredItems(cat);
    const visible = items.slice(0, state.srdLimit);
    let selected = items.find(function (item) { return item.id === state.srdDetail; }) || items[0];
    if (selected) state.srdDetail = selected.id;

    const cats = CATS.map(function (entry) {
      const count = allItems(entry.id).length;
      return '<button type="button" class="srd-cat' + (cat === entry.id ? ' is-active' : '') + '" data-rpg-srd-cat="' + entry.id + '">' +
        MF.icon(entry.icon) + '<span>' + entry.label + '</span><b>' + count + '</b></button>';
    }).join('');

    let filters = '';
    if (cat === 'spells') {
      filters = '<select class="select-compact" id="srdLevel" aria-label="Уровень"><option value="all">Все уровни</option>' +
        '<option value="0"' + (state.srdLevel === '0' ? ' selected' : '') + '>Заговоры</option>' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (level) {
          return '<option value="' + level + '"' + (String(state.srdLevel) === String(level) ? ' selected' : '') + '>' + level + '-й уровень</option>';
        }).join('') + '</select>' +
        '<select class="select-compact" id="srdSchool" aria-label="Школа"><option value="all">Все школы</option>' +
        Object.keys(SCHOOLS).map(function (key) {
          return '<option value="' + key + '"' + (state.srdSchool === key ? ' selected' : '') + '>' + SCHOOLS[key] + '</option>';
        }).join('') + '</select>' +
        '<select class="select-compact" id="srdClass" aria-label="Класс"><option value="all">Все классы</option>' +
        (MF.SRD.classes || []).map(function (entry) {
          const slug = entry.id.replace('class_', '');
          return '<option value="' + MF.esc(slug) + '"' + (state.srdClass === slug ? ' selected' : '') + '>' + MF.esc(entry.name) + '</option>';
        }).join('') + '</select>';
    }

    const list = visible.length ? visible.map(function (item) {
      return '<button type="button" class="srd-item' + (selected && selected.id === item.id ? ' is-active' : '') + '" data-rpg-srd-item="' + MF.esc(item.id) + '">' +
        '<span class="srd-icon srd-icon--' + MF.esc(cat === 'spells' ? item.school : cat) + '">' + MF.icon(iconFor(cat, item)) + '</span>' +
        '<span class="srd-item-copy"><strong>' + MF.esc(itemTitle(item)) + '</strong><small>' + MF.esc(metaFor(cat, item)) + '</small></span></button>';
    }).join('') : '<div class="rpg-empty">Ничего не найдено.</div>';

    return '<div class="rpg-section srd-shell"><div class="srd-cats">' + cats + '</div>' +
      '<div class="srd-toolbar"><div class="srd-search"><input class="input" id="srdSearch" value="' + MF.esc(state.srdQuery || '') + '" placeholder="Поиск по справочнику…" aria-label="Поиск по справочнику"><button class="btn btn-soft btn-sm" data-rpg-srd-search>' + MF.icon('i-search') + '</button></div>' +
      filters + '<span class="srd-count">' + visible.length + ' из ' + items.length + '</span></div>' +
      '<div class="srd-layout"><div class="srd-list">' + list + (items.length > visible.length ? '<button type="button" class="btn btn-ghost btn-sm srd-more" data-rpg-srd-more>Показать ещё</button>' : '') + '</div><article class="srd-detail">' + detailFor(cat, selected) + '</article></div>' +
      '<p class="srd-source">SRD 5.2.1 © Wizards of the Coast, CC-BY-4.0. Дополнительные предыстории и черты — SRD 5.1, совместимы с 5.2. Источник: sycarion/5e-2024-SRD. Перевод и адаптация для Chronica.</p></div>';
  };

  function table() {
    const data = MF.state.data || (MF.state.data = {});
    data.rpg = data.rpg || {};
    data.rpg.table = data.rpg.table || {};
    const t = data.rpg.table;
    t.role = t.role === 'gm' ? 'gm' : 'player';
    t.profileName = t.profileName || 'Игрок';
    t.map = t.map || '';
    t.chat = Array.isArray(t.chat) ? t.chat : [];
    t.tokens = Array.isArray(t.tokens) ? t.tokens : [];
    t.tokens.forEach(function (token) {
      token.hp = Number(token.hp) || 0;
      token.maxHp = Number(token.maxHp) || 0;
      token.ac = Number(token.ac) || 0;
      token.isMonster = !!token.isMonster;
      token.conditions = Array.isArray(token.conditions) ? token.conditions : [];
    });
    return t;
  }

  function tableSave() {
    if (MF.saveNow) MF.saveNow().catch(function () {});
  }

  function pushChat(entry) {
    const t = table();
    t.chat.push(Object.assign({ id: MF.uid('msg'), at: new Date().toISOString() }, entry));
    t.chat = t.chat.slice(-200);
    tableSave();
  }

  function chatRows(t) {
    const visible = t.chat.filter(function (message) { return t.role === 'gm' || !message.secret; });
    if (!visible.length) return '<div class="rpg-empty">Пока тихо. Броски и сообщения появятся здесь.</div>';
    return visible.slice(-40).map(function (message) {
      if (message.kind === 'roll') {
        return '<div class="rpg-chat-row is-roll' + (message.secret ? ' is-secret' : '') + '"><div><strong>' + MF.esc(message.author) + '</strong>' +
          '<small>' + MF.esc(message.formula || '') + (message.detail ? ' · ' + MF.esc(message.detail) : '') + (message.secret ? ' · скрытый' : '') + '</small></div>' +
          '<b>' + MF.esc(message.total == null ? '' : message.total) + '</b></div>';
      }
      return '<div class="rpg-chat-row"><strong>' + MF.esc(message.author) + '</strong><p>' + MF.esc(message.text) + '</p></div>';
    }).join('');
  }

  function tableCard(sheet) {
    const abilities = sheet.abilities || {};
    const dex = Number(abilities.dex) || 10;
    const hpMax = Math.max(0, Number(sheet.hpMax) || 0);
    const hpNow = Math.max(0, Number(sheet.hpCurrent != null ? sheet.hpCurrent : hpMax) || 0);
    const pct = hpMax ? Math.min(100, Math.round(hpNow / hpMax * 100)) : 0;
    const mini = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(function (key) {
      return '<span><b>' + key.toUpperCase() + '</b>' + (abilities[key] || 10) + '<small>' + MF.dndModifier(abilities[key] || 10) + '</small></span>';
    }).join('');
    const initials = String(sheet.name || '?').trim().slice(0, 2).toUpperCase();
    const avatar = sheet.portrait
      ? '<span class="rpg-party-avatar has-image" style="background-image:url(&quot;' + MF.esc(sheet.portrait) + '&quot;)" aria-hidden="true"></span>'
      : '<span class="rpg-party-avatar" aria-hidden="true">' + MF.esc(initials) + '</span>';
    const money = sheet.money ? '<div class="rpg-party-line"><b>Монеты</b>' + MF.esc(sheet.money) + '</div>' : '';
    const items = sheet.equipment ? '<div class="rpg-party-line"><b>Предметы</b>' + MF.esc(String(sheet.equipment).replace(/\n+/g, ' · ').slice(0, 120)) + '</div>' : '';
    const spells = sheet.spells ? '<div class="rpg-party-line"><b>Заклинания</b>' + MF.esc(String(sheet.spells).replace(/\n+/g, ' · ').slice(0, 120)) + '</div>' : '';
    const allies = sheet.allies ? '<div class="rpg-party-line"><b>Союзники</b>' + MF.esc(String(sheet.allies).replace(/\n+/g, ' · ').slice(0, 100)) + '</div>' : '';
    return '<article class="rpg-party-card' + (sheet.kind === 'monster' ? ' is-monster' : '') + '"><header>' + avatar +
      '<div class="rpg-party-copy"><strong>' + MF.esc(sheet.name) + '</strong><small>' +
      MF.esc([MF.dndClassLabel(sheet.className), sheet.species, sheet.level ? 'ур. ' + sheet.level : ''].filter(Boolean).join(' · ')) + '</small>' +
      (sheet.kind === 'monster' ? '<span class="rpg-party-badge">монстр</span>' : '') + '</div>' +
      '<span class="rpg-party-ac">КД <b>' + MF.esc(sheet.ac || '—') + '</b></span></header>' +
      '<div class="rpg-party-hp"><span><b>' + hpNow + '</b> / ' + hpMax + ' хитов</span><div><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="rpg-party-abilities">' + mini + '</div>' + money + items + spells + allies +
      '<footer><button class="btn btn-soft btn-sm" type="button" data-action="edit-dnd-sheet" data-id="' + MF.esc(sheet.id) + '">' + MF.icon('i-edit') + 'Открыть лист</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-rpg-table-init="' + MF.esc(sheet.id) + '">' + MF.icon('i-swords') + 'В инициативу</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-rpg-table-d20="' + MF.esc(sheet.id) + '">d20 ' + MF.dndModifier(dex) + '</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-rpg-share-sheet="' + MF.esc(sheet.id) + '">' + MF.icon('i-upload') + 'Поделиться</button></footer></article>';
  }

  function sideTracker(gm) {
    const enc = MF.rpgEncounter ? MF.rpgEncounter() : { round: 1, turn: 0, combatants: [] };
    const fighters = MF.rpgSortedFighters ? MF.rpgSortedFighters(enc) : (enc.combatants || []);
    const turn = Math.max(0, Math.min(enc.turn, Math.max(0, fighters.length - 1)));
    const rows = fighters.map(function (fighter, index) {
      return '<li class="rpg-side-init-row' + (index === turn ? ' is-current' : '') + (fighter.acted ? ' is-done' : '') + '">' +
        '<span>' + (index + 1) + '</span><strong>' + MF.esc(fighter.name) + '</strong>' +
        (fighter.maxHp ? '<em>' + fighter.hp + '/' + fighter.maxHp + '</em>' : '') +
        '<b>' + fighter.initiative + '</b>' +
        '<button type="button" class="rpg-side-init-x" data-table-init-remove="' + MF.esc(fighter.id) + '" title="Убрать из боя" aria-label="Убрать из боя">' + MF.icon('i-x') + '</button></li>';
    }).join('');
    return '<div class="rpg-table-side-head"><h2>Инициатива</h2><span>раунд ' + enc.round + '</span></div>' +
      '<div class="rpg-side-init-actions">' +
      '<button type="button" class="btn btn-soft btn-sm" data-table-init-roll>' + MF.icon('i-dice') + 'Бросить всем</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-table-init-next>' + 'Следующий' + MF.icon('i-chevron-right') + '</button></div>' +
      (rows ? '<ol class="rpg-side-init">' + rows + '</ol>' : '<div class="rpg-empty">Фишки на карте ещё не в бою. Нажмите «Бросить всем».</div>');
  }
  /* =========================================================
     Бой на столе держим в согласии с картой: одна фишка — один боец.
     Бойцы без фишки на карте (призраки и дубли) в порядок хода не попадают,
     а потерянную привязку к фишке восстанавливаем по имени.
     ========================================================= */
  function reconcileEncounter() {
    const enc = MF.rpgEncounter ? MF.rpgEncounter() : null;
    if (!enc) return null;
    const tokens = (table().tokens || []).filter(function (token) { return token && token.id; });
    const signature = function (list) {
      return list.map(function (fighter) { return fighter.id + ':' + (fighter.tokenId || ''); }).join('|');
    };
    const before = signature(enc.combatants || []);
    const byId = {};
    const byName = {};
    tokens.forEach(function (token) {
      byId[token.id] = token;
      const key = MF.normalize(token.name || '');
      if (!key) return;
      (byName[key] = byName[key] || []).push(token);
    });

    const claimed = {};
    const kept = [];
    (enc.combatants || []).forEach(function (fighter) {
      if (!fighter) return;
      const name = String(fighter.name || '').trim();
      if (!name) return;
      if (fighter.tokenId) {
        const token = byId[fighter.tokenId];
        if (!token || claimed[token.id]) return;   /* фишки нет на карте или это дубль */
        claimed[token.id] = fighter;
        kept.push(fighter);
        return;
      }
      /* Боец, сохранённый до появления привязки: если на карте есть фишка
         с таким же именем — это тот же персонаж, просто без tokenId. */
      const candidates = byName[MF.normalize(name)] || [];
      const free = candidates.filter(function (token) { return !claimed[token.id]; })[0];
      if (free) {
        fighter.tokenId = free.id;
        if (free.sheetId) fighter.sheetId = free.sheetId;
        claimed[free.id] = fighter;
        kept.push(fighter);
        return;
      }
      if (candidates.length) return;               /* имя уже занято фишкой — дубль */
      kept.push(fighter);                          /* добавлен вручную — не трогаем */
    });

    enc.combatants = kept;
    if (enc.turn >= kept.length) enc.turn = 0;
    /* Починили бой по карте — сразу запомнили, чтобы порядок не «оживал» после перезапуска */
    if (before !== signature(kept) && MF.saveNow) MF.saveNow().catch(function () {});
    return enc;
  }
  MF.rpgReconcileEncounter = reconcileEncounter;

  function fighterForToken(token) {
    return {
      id: MF.uid('cb'),
      tokenId: token.id,
      name: token.name || 'Фишка',
      sheetId: token.sheetId || '',
      initiative: 0,
      initMod: 0,
      hp: Number(token.hp) || 0,
      maxHp: Number(token.maxHp) || 0,
      note: token.isMonster ? 'монстр' : '',
      acted: false,
      conditions: (token.conditions || []).slice()
    };
  }

  function tableTokens() {
    return (table().tokens || []).filter(function (token) { return token && token.id; });
  }

  MF.renderGameTable = function () {
    const t = table();
    if (MF.rpgEncounter) reconcileEncounter();
    const gm = t.role === 'gm';
    const all = sheets();
    const characters = all.filter(function (sheet) { return sheet.kind !== 'monster'; });
    const monsters = all.filter(function (sheet) { return sheet.kind === 'monster'; });
    const tokens = t.tokens.map(function (token) {
      const inner = token.portrait
        ? '<img src="' + MF.esc(token.portrait) + '" alt="">'
        : MF.esc(String(token.name || '?').slice(0, 2));
      let badge = '';
      if (token.maxHp > 0) {
        let hpText = token.hp + '/' + token.maxHp;
        if (!gm && token.isMonster) {
          const ratio = token.hp / token.maxHp;
          hpText = ratio >= 0.99 ? 'Цел' : ratio >= 0.6 ? 'Ранен' : ratio >= 0.25 ? 'Тяжело ранен' : token.hp <= 0 ? 'Повержен' : 'При смерти';
        }
        badge += '<span class="rpg-token-badge">' + MF.esc(hpText) + (gm && token.ac ? ' · КД ' + token.ac : '') + '</span>';
      }
      const dots = token.conditions.length
        ? '<span class="rpg-token-cond">' + token.conditions.map(function (id) {
            const condition = MF.conditionMeta ? MF.conditionMeta(id) : null;
            return '<i title="' + MF.esc(condition ? condition.label + ': ' + condition.rule : id) + '"></i>';
          }).join('') + '</span>'
        : '';
      return '<div class="rpg-token-wrap" style="left:' + (Number(token.x) || 50) + '%;top:' + (Number(token.y) || 50) + '%">' +
        '<button type="button" class="rpg-token" data-rpg-token="' + MF.esc(token.id) + '" title="' + MF.esc(token.name) + '">' + inner + '</button>' +
        dots + badge + '</div>';
    }).join('');
    const map = t.map
      ? '<div class="rpg-map-canvas" data-rpg-map-canvas><img class="rpg-map-image" src="' + MF.esc(t.map) + '" alt="Карта стола" draggable="false">' + tokens + '</div>'
      : '<div class="rpg-map-empty">' + MF.icon('i-map') + '<span>' + (gm ? 'Загрузите карту поля боя или города.' : 'Мастер ещё не загрузил карту.') + '</span></div>';
    const charsHtml = characters.length
      ? '<div class="rpg-party-grid">' + characters.map(tableCard).join('') + '</div>'
      : '<div class="empty-state rpg-table-empty"><div class="empty-medallion">' + MF.icon('i-users') + '</div><h2 class="empty-title">Персонажей пока нет</h2><p class="empty-text">Создайте лист персонажа или импортируйте код друга.</p><button class="btn btn-primary" data-action="new-dnd-sheet">' + MF.icon('i-plus') + 'Новый лист</button></div>';
    const monstersHtml = gm
      ? '<div class="rpg-table-subhead"><h3>Монстры</h3><span>видит только мастер</span></div>' +
        (monsters.length ? '<div class="rpg-party-grid">' + monsters.map(tableCard).join('') + '</div>' : '<div class="rpg-empty">Добавьте монстра из бестиария или создайте лист с типом «Монстр».</div>')
      : '';
    return '<div class="rpg-table-shell"><section class="rpg-section rpg-table-main"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-users') + 'Игровой стол</h2>' +
      '<div class="rpg-table-actions"><button class="btn btn-ghost btn-sm" data-rpg-session-save title="Запомнить карту, фишки и бой">' + MF.icon('i-download') + 'Сохранить сессию</button>' + '<button class="btn btn-ghost btn-sm" data-rpg-session-load title="Вернуть карту, фишки и бой">' + MF.icon('i-upload') + 'Загрузить</button>' + '<button class="btn btn-soft btn-sm" data-rpg-party-init>' + MF.icon('i-swords') + 'Инициатива всем</button>' +
      '<button class="btn btn-ghost btn-sm" data-rpg-import-sheet>' + MF.icon('i-upload') + 'Импорт персонажа</button>' +
      '<button class="btn btn-primary btn-sm" data-action="new-dnd-sheet">' + MF.icon('i-plus') + 'Новый лист</button></div></div>' +
      '<div class="rpg-table-bar"><label class="rpg-master-toggle"><span class="switch"><input type="checkbox" id="rpgMasterMode"' + (gm ? ' checked' : '') + '><span class="switch-track"></span></span><span>Режим мастера</span></label>' +
      '<input class="input" id="rpgTableName" value="' + MF.esc(t.profileName) + '" maxlength="80" aria-label="Ваше имя за столом">' +
      '<button class="btn btn-soft btn-sm" data-rpg-save-profile>Сохранить</button><span class="rpg-table-online">локальный стол · онлайн позже</span></div>' +
      '<div class="rpg-table-map"><div class="rpg-table-map-head"><h3>Карта</h3>' + (gm ? '<button class="btn btn-ghost btn-sm" data-rpg-map-upload>' + MF.icon('i-upload') + 'Загрузить карту</button>' : '') + '</div>' + map + '</div>' +
      '<div class="rpg-table-subhead"><h3>Персонажи</h3><span>' + characters.length + ' за столом</span></div>' + charsHtml + monstersHtml +
      '<p class="rpg-table-hint">Игроки видят персонажей, союзников, монеты, предметы и заклинания. Монстры и карта мастера доступны только в режиме «Мастер». Код персонажа можно передать в Discord, а друг импортирует его кнопкой «Импорт персонажа».</p></section>' +
      '<aside class="rpg-section rpg-table-side">' + sideTracker(gm) +
      '<div class="rpg-table-side-head"><h2>Чат стола</h2><span>локально</span></div>' +
      '<div class="rpg-chat" id="rpgChat">' + chatRows(t) + '</div>' +
      '<div class="rpg-chat-dice">' + [4, 6, 8, 10, 12, 20, 100].map(function (sides) {
        return '<button type="button" class="rpg-chat-die" data-rpg-chat-die="' + sides + '">d' + sides + '</button>';
      }).join('') + (gm ? '<button type="button" class="rpg-chat-die is-secret" data-rpg-secret-roll="20" title="Скрытый бросок d20 — виден только мастеру">скрытый</button>' : '') + '</div>' +
      '<form class="rpg-chat-form" id="rpgChatForm"><input class="input" id="rpgChatInput" maxlength="500" placeholder="Сообщение столу…" aria-label="Сообщение столу"><button class="btn btn-primary btn-sm" type="submit">' + MF.icon('i-arrow-right') + '</button></form>' +
      '<p class="field-hint">Броски кубиков попадают в чат. Сообщения и броски сохраняются в летописи; сервер для онлайна появится позже.</p></aside></div>';
  };

  function diceHistoryHtml(history) {
    if (!history.length) return '<div class="rpg-empty">Броски появятся здесь.</div>';
    return history.slice(0, 30).map(function (entry) {
      return '<div class="rpg-dice-row"><div><strong>' + MF.esc(entry.formula) + '</strong><small>' + MF.esc(entry.detail) + '</small></div><b>' + MF.esc(entry.total) + '</b></div>';
    }).join('');
  }

  MF.renderRpgDice = function () {
    const history = MF.state.diceHistory || [];
    const last = ui().rpgDiceLast;
    return '<div class="rpg-dice-layout"><section class="rpg-section rpg-dice-panel"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-dice') + 'Кости</h2><span class="rpg-round">D&D</span></div>' +
      '<div class="rpg-die-grid">' + [4, 6, 8, 10, 12, 20, 100].map(function (sides) {
        return '<button class="rpg-die" type="button" data-rpg-die="' + sides + '"><b>d' + sides + '</b><small>' + (sides === 20 ? 'проверка' : 'урон') + '</small></button>';
      }).join('') + '</div>' +
      '<div class="rpg-dice-controls"><label class="form-field"><span class="field-label">Количество</span><input class="input" id="rpgDiceCount" type="number" min="1" max="20" value="1"></label>' +
      '<label class="form-field"><span class="field-label">Модификатор</span><input class="input" id="rpgDiceMod" type="number" value="0"></label>' +
      '<label class="form-field"><span class="field-label">Режим</span><select class="select" id="rpgDiceMode"><option value="normal">Обычный</option><option value="adv">Преимущество</option><option value="dis">Помеха</option></select></label></div>' +
      '<div class="rpg-dice-formula"><input class="input" id="rpgDiceFormula" placeholder="2d6+3" aria-label="Формула броска"><button class="btn btn-primary btn-sm" type="button" data-rpg-roll-formula>Бросить</button></div>' +
      '<div class="rpg-dice-result" id="rpgDiceResult">' + (last ? '<strong>' + MF.esc(last.total) + '</strong><span>' + MF.esc(last.formula) + ' · ' + MF.esc(last.detail) + '</span>' : '<span>Бросьте кость или введите формулу.</span>') + '</div></section>' +
      '<aside class="rpg-section rpg-dice-history"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-hourglass') + 'История</h2>' +
      (history.length ? '<button class="btn btn-ghost btn-sm" data-rpg-clear-dice>Очистить</button>' : '') + '</div><div id="rpgDiceHistory">' + diceHistoryHtml(history) + '</div></aside></div>';
  };

  function saveDiceHistory() {
    try { localStorage.setItem('mifarium.diceHistory', JSON.stringify((MF.state.diceHistory || []).slice(0, 30))); } catch (e) {}
  }

  function paintDice(result) {
    const box = MF.$('#rpgDiceResult');
    if (box) box.innerHTML = '<strong>' + MF.esc(result.total) + '</strong><span>' + MF.esc(result.formula) + ' · ' + MF.esc(result.detail) + '</span>';
    const history = MF.$('#rpgDiceHistory');
    if (history) history.innerHTML = diceHistoryHtml(MF.state.diceHistory || []);
  }

  function rollDice(formula, mode) {
    const result = MF.dndRollFormula(formula, mode || 'normal');
    if (!result) {
      MF.toast('Проверьте формулу', 'Используйте формат 2d6+3 или d20.', 'error');
      return;
    }
    MF.state.dndSheet = MF.state.dndSheet || null;
    MF.state.diceHistory = MF.state.diceHistory || [];
    MF.state.diceHistory.unshift(result);
    MF.state.diceHistory = MF.state.diceHistory.slice(0, 30);
    ui().rpgDiceLast = result;
    saveDiceHistory();
    paintDice(result);
    const t = table();
    pushChat({
      author: t.profileName || 'Игрок', role: t.role, kind: 'roll',
      text: result.formula, formula: result.formula, total: result.total, detail: result.detail
    });
    const chat = MF.$('#rpgChat');
    if (chat) chat.innerHTML = chatRows(t);
  }

  function addToInitiative(sheetIds, all) {
    const enc = data().rpg && data().rpg.encounter;
    if (!enc) return;
    enc.combatants = enc.combatants || [];
    if (all) enc.combatants = enc.combatants.filter(function (fighter) { return !fighter.sheetId; });
    const chosen = sheets().filter(function (sheet) { return all || sheetIds.indexOf(sheet.id) !== -1; });
    chosen.forEach(function (sheet) {
      const dex = Number((sheet.abilities || {}).dex) || 10;
      const mod = Math.floor((dex - 10) / 2);
      const roll = MF.dndRollFormula('1d20');
      enc.combatants.push({
        id: MF.uid('cb'), name: sheet.name, note: MF.dndClassLabel(sheet.className),
        initiative: (roll ? roll.total : 10) + mod,
        hp: Number(sheet.hpCurrent != null ? sheet.hpCurrent : sheet.hpMax) || 0,
        maxHp: Number(sheet.hpMax) || 0, sheetId: sheet.id
      });
    });
    enc.turn = 0;
    if (MF.saveNow) MF.saveNow().catch(function () {});
    MF.toast('Инициатива', chosen.length + ' бойцов добавлено.', 'success');
    if (MF.state.page === 'rpg') {
      MF.state.ui.rpgTab = 'initiative';
      MF.renderCurrentPage({ keepScroll: true });
    }
  }

  function encodeSheet(sheet) {
    const copy = {
      name: sheet.name, edition: sheet.edition, className: sheet.className, subclass: sheet.subclass,
      level: sheet.level, species: sheet.species, background: sheet.background, alignment: sheet.alignment,
      abilities: sheet.abilities, saves: sheet.saves, skills: sheet.skills, ac: sheet.ac,
      hpMax: sheet.hpMax, hpCurrent: sheet.hpCurrent, speed: sheet.speed, hitDice: sheet.hitDice,
      proficiency: sheet.proficiency, equipment: sheet.equipment, spells: sheet.spells,
      features: sheet.features, notes: sheet.notes, kind: sheet.kind, money: sheet.money, allies: sheet.allies
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify({ kind: 'chronica.dndSheet', v: 1, sheet: copy }))));
  }

  function decodeSheet(code) {
    const text = decodeURIComponent(escape(atob(String(code || '').trim())));
    const payload = JSON.parse(text);
    if (!payload || payload.kind !== 'chronica.dndSheet' || !payload.sheet || !payload.sheet.name) throw new Error('bad code');
    return payload.sheet;
  }

  function plainText(htmlText) {
    return String(htmlText || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function addMonsterToTable(id) {
    const monster = (MF.SRD.monsters || []).find(function (entry) { return entry.id === id; });
    if (!monster) return;
    const data = MF.state.data;
    data.dndSheets = data.dndSheets || [];
    const ac = parseInt(String(monster.ac || ''), 10) || 10;
    const hp = parseInt(String(monster.hp || ''), 10) || 10;
    const speed = parseInt(String(monster.speed || ''), 10) || 30;
    const features = (monster.sections || []).map(function (section) {
      return section.title + ': ' + plainText(section.text);
    }).join('\n\n').slice(0, 4000);
    data.dndSheets.push({
      id: MF.uid('dnd'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      name: monster.name, kind: 'monster', edition: '5e', className: 'Монстр', subclass: '',
      level: 1, species: monster.type || '', background: '', alignment: '',
      abilities: monster.abilities || {}, saves: [], skills: [], ac: ac, hpMax: hp, hpCurrent: hp,
      speed: speed, hitDice: '', proficiency: '+2', equipment: '', spells: '', features: features,
      notes: 'SRD 5.2.1 · ' + (monster.cr ? 'CR ' + monster.cr : ''), money: '', allies: '', portrait: ''
    });
    tableSave();
    MF.toast('Монстр на столе', monster.name + ' добавлен в список мастера.', 'success');
    ui().rpgTab = 'table';
    MF.renderCurrentPage({ keepScroll: true });
  }

  function readImageFile(file, maxSize, callback) {
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { callback(''); };
      img.src = reader.result;
    };
    reader.onerror = function () { callback(''); };
    reader.readAsDataURL(file);
  }

  MF.bindTableTokens = function () {
    const canvas = MF.$('[data-rpg-map-canvas]');
    if (!canvas) return;
    const t = table();
    const closeMenu = function () {
      const existing = MF.$('[data-token-menu]');
      if (existing) existing.remove();
    };

    const openMenu = function (token, x, y) {
      closeMenu();
      const menu = document.createElement('div');
      menu.className = 'rpg-token-menu';
      menu.setAttribute('data-token-menu', token.id);
      menu.innerHTML = '<div class="rpg-token-menu-head"><strong>' + MF.esc(token.name) + '</strong>' +
        (token.maxHp ? '<small>' + token.hp + ' / ' + token.maxHp + (token.ac ? ' · КД ' + token.ac : '') + '</small>' : '<small>хиты не заданы</small>') + '</div>' +
        (token.maxHp ? '' : '<div class="rpg-token-menu-hp"><input class="input" type="number" min="1" max="999" value="10" data-token-max aria-label="Максимум хитов">' +
          '<input class="input" type="number" min="1" max="40" value="12" data-token-ac aria-label="КД">' +
          '<button type="button" class="btn btn-soft btn-sm" data-token-setmax>Задать</button></div>') +
        '<div class="rpg-token-menu-hp"><input class="input" type="number" min="1" max="999" value="5" data-token-amount aria-label="Сколько">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-token-damage>Урон</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-token-heal>Исцелить</button></div>' +
      '<div class="rpg-token-quick"><button type="button" class="btn btn-ghost btn-sm" data-token-quick="-5" title="Снять 5 хитов">−5</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-token-quick="-1" title="Снять 1 хит">−1</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-token-quick="1" title="Вернуть 1 хит">+1</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-token-quick="5" title="Вернуть 5 хитов">+5</button></div>' +
        '<div class="rpg-token-menu-cond">' + MF.DND_CONDITIONS.map(function (condition) {
          return '<button type="button" class="rpg-cond-chip' + (token.conditions.indexOf(condition.id) !== -1 ? ' is-on' : '') + '" data-token-cond="' + condition.id + '" title="' + MF.esc(condition.rule) + '">' + MF.esc(condition.label) + '</button>';
        }).join('') + '</div>' +
        '<div class="rpg-token-menu-foot"><button type="button" class="btn btn-danger btn-sm" data-token-remove>Убрать фишку</button></div>';
      document.body.appendChild(menu);
      const rect = menu.getBoundingClientRect();
      menu.style.left = Math.min(window.innerWidth - rect.width - 12, Math.max(12, x)) + 'px';
      menu.style.top = Math.min(window.innerHeight - rect.height - 12, Math.max(12, y)) + 'px';

      const amount = function () { return Math.max(1, Math.round(Number(menu.querySelector('[data-token-amount]').value) || 0)); };
      const applyHp = function (delta, keepOpen) {
        if (!token.maxHp) { MF.toast('Хиты не заданы', 'Укажите максимум хитов в листе персонажа.', 'info'); return; }
        token.hp = Math.max(0, Math.min(token.maxHp, (Number(token.hp) || 0) + delta));
        if (token.hp === 0 && token.conditions.indexOf('unconscious') === -1) token.conditions.push('unconscious');
        if (token.hp > 0) token.conditions = token.conditions.filter(function (id) { return id !== 'unconscious'; });
        if (MF.saveNow) MF.saveNow().catch(function () {});
        if (keepOpen) {
          /* быстрые кнопки: меню не закрываем, чтобы досчитать серию ударов */
          const label = menu.querySelector('.rpg-token-menu-head small');
          if (label) label.textContent = token.hp + ' / ' + token.maxHp + (token.ac ? ' · КД ' + token.ac : '');
          MF.renderCurrentPage({ keepScroll: true });
          return;
        }
        closeMenu();
        MF.renderCurrentPage({ keepScroll: true });
      };
      menu.querySelector('[data-token-damage]').addEventListener('click', function () { applyHp(-amount()); });
      menu.querySelector('[data-token-heal]').addEventListener('click', function () { applyHp(amount()); });
      Array.prototype.slice.call(menu.querySelectorAll('[data-token-quick]')).forEach(function (button) {
        button.addEventListener('click', function () { applyHp(Number(button.getAttribute('data-token-quick')) || 0, true); });
      });
      const setMax = menu.querySelector('[data-token-setmax]');
      if (setMax) setMax.addEventListener('click', function () {
        const max = Math.max(1, Math.round(Number(menu.querySelector('[data-token-max]').value) || 0));
        const ac = Math.max(0, Math.round(Number(menu.querySelector('[data-token-ac]').value) || 0));
        token.maxHp = max;
        token.hp = max;
        token.ac = ac;
        if (MF.saveNow) MF.saveNow().catch(function () {});
        closeMenu();
        MF.renderCurrentPage({ keepScroll: true });
      });
      Array.prototype.slice.call(menu.querySelectorAll('[data-token-cond]')).forEach(function (chip) {
        chip.addEventListener('click', function () {
          const id = chip.getAttribute('data-token-cond');
          const index = token.conditions.indexOf(id);
          if (index === -1) token.conditions.push(id);
          else token.conditions.splice(index, 1);
          if (MF.saveNow) MF.saveNow().catch(function () {});
          closeMenu();
          MF.renderCurrentPage({ keepScroll: true });
        });
      });
      menu.querySelector('[data-token-remove]').addEventListener('click', function () {
        t.tokens = t.tokens.filter(function (item) { return item.id !== token.id; });
        /* убираем фишку — убираем и её бойца из порядка хода */
        const enc = MF.rpgEncounter ? MF.rpgEncounter() : null;
        if (enc) {
          enc.combatants = (enc.combatants || []).filter(function (fighter) { return fighter.tokenId !== token.id; });
          if (enc.turn >= enc.combatants.length) enc.turn = 0;
        }
        if (MF.saveNow) MF.saveNow().catch(function () {});
        closeMenu();
        MF.renderCurrentPage({ keepScroll: true });
      });
    };

    MF.$$('[data-rpg-token]').forEach(function (el) {
      let dragging = false;
    let startX = 0;
    let startY = 0;
      const wrapper = el.closest('.rpg-token-wrap') || el;
      const move = function (event) {
        if (!dragging) return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
        const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
        wrapper.style.left = x + '%';
        wrapper.style.top = y + '%';
        wrapper.dataset.x = String(Math.round(x));
        wrapper.dataset.y = String(Math.round(y));
      };
      const finish = function (event) {
        if (!dragging) return;
        dragging = false;
        el.classList.remove('is-dragging');
        const id = el.getAttribute('data-rpg-token');
        const entry = (t.tokens || []).find(function (item) { return item.id === id; });
        if (entry) {
          entry.x = Number(wrapper.dataset.x) || 50;
          entry.y = Number(wrapper.dataset.y) || 50;
          if (MF.saveNow) MF.saveNow().catch(function () {});
        }
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', finish);
      /* короткий клик без перетаскивания открывает панель фишки */
      if (event && Math.abs(event.clientX - startX) < 5 && Math.abs(event.clientY - startY) < 5) {
        const clicked = (t.tokens || []).find(function (item) { return item.id === id; });
        if (clicked) openMenu(clicked, event.clientX, event.clientY);
      }
      };
      el.addEventListener('pointerdown', function (event) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        dragging = true;
      startX = event.clientX;
      startY = event.clientY;
        el.classList.add('is-dragging');
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', finish);
      });
      el.addEventListener('contextmenu', function (event) {
        event.preventDefault();
        event.stopPropagation();
        const id = el.getAttribute('data-rpg-token');
        const token = (t.tokens || []).find(function (item) { return item.id === id; });
        if (token) openMenu(token, event.clientX, event.clientY);
      });
    });

    if (!MF.state.ui.tableMenuBound) {
      MF.state.ui.tableMenuBound = true;
      document.addEventListener('click', function (event) {
        if (!event.target.closest('[data-token-menu]') && !event.target.closest('[data-rpg-token]')) closeMenu();
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') closeMenu();
      });
    }
  };
  MF.bindSrdTools = function () {
    MF.$$('[data-rpg-srd-cat]').forEach(function (button) {
      button.addEventListener('click', function () {
        ui().srdCategory = button.getAttribute('data-rpg-srd-cat');
        ui().srdDetail = '';
        ui().srdQuery = '';
        ui().srdLevel = 'all';
        ui().srdSchool = 'all';
        ui().srdClass = 'all';
        ui().srdLimit = 60;
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    const search = MF.$('#srdSearch');
    const searchNow = function () {
      if (!search) return;
      ui().srdQuery = search.value || '';
      ui().srdDetail = '';
      ui().srdLimit = 60;
      MF.renderCurrentPage({ keepScroll: true });
    };
    if (search) {
      search.addEventListener('keydown', function (event) { if (event.key === 'Enter') { event.preventDefault(); searchNow(); } });
      search.addEventListener('change', searchNow);
    }
    const searchButton = MF.$('[data-rpg-srd-search]');
    if (searchButton) searchButton.addEventListener('click', searchNow);
    const level = MF.$('#srdLevel');
    if (level) level.addEventListener('change', function () { ui().srdLevel = level.value; ui().srdDetail = ''; ui().srdLimit = 60; MF.renderCurrentPage({ keepScroll: true }); });
    const school = MF.$('#srdSchool');
    if (school) school.addEventListener('change', function () { ui().srdSchool = school.value; ui().srdDetail = ''; ui().srdLimit = 60; MF.renderCurrentPage({ keepScroll: true }); });
    const klass = MF.$('#srdClass');
    if (klass) klass.addEventListener('change', function () { ui().srdClass = klass.value; ui().srdDetail = ''; ui().srdLimit = 60; MF.renderCurrentPage({ keepScroll: true }); });
    MF.$$('[data-rpg-srd-item]').forEach(function (button) {
      button.addEventListener('click', function () {
        ui().srdDetail = button.getAttribute('data-rpg-srd-item');
        MF.renderCurrentPage({ keepScroll: true });
        if (window.innerWidth <= 900) {
          window.setTimeout(function () {
            const detail = MF.$('.srd-detail');
            if (detail) detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
          }, 40);
        }
      });
    });
    const retry = MF.$('[data-rpg-retry-srd]');
    if (retry) retry.addEventListener('click', function () {
      MF.state.srdError = '';
      MF.state.srdLoading = null;
      MF.renderCurrentPage({ keepScroll: true });
    });
    const more = MF.$('[data-rpg-srd-more]');
    if (more) more.addEventListener('click', function () {
      ui().srdLimit = (ui().srdLimit || 60) + 60;
      MF.renderCurrentPage({ keepScroll: true });
    });
    const addSpell = MF.$('[data-rpg-add-spell]');
    if (addSpell) addSpell.addEventListener('click', function () {
      const select = MF.$('#srdSpellSheet');
      const sheet = select && sheets().find(function (entry) { return entry.id === select.value; });
      const spell = (MF.SRD.spells || []).find(function (entry) { return entry.id === addSpell.getAttribute('data-rpg-add-spell'); });
      if (!sheet || !spell) { MF.toast('Выберите лист', 'Сначала создайте лист персонажа.', 'error'); return; }
      const current = String(sheet.spells || '');
      if (current.toLowerCase().indexOf(spell.name.toLowerCase()) !== -1) {
        MF.toast('Уже есть', 'Это заклинание уже записано в лист.', 'success');
        return;
      }
      sheet.spells = (current ? current.replace(/\s+$/, '') + '\n' : '') + spell.name;
      if (MF.saveNow) MF.saveNow().catch(function () {});
      MF.toast('Заклинание добавлено', spell.name + ' → ' + sheet.name, 'success');
    });

    MF.$$('[data-rpg-table-init]').forEach(function (button) {
      button.addEventListener('click', function () { addToInitiative([button.getAttribute('data-rpg-table-init')], false); });
    });
    const partyInit = MF.$('[data-rpg-party-init]');
    if (partyInit) partyInit.addEventListener('click', function () { addToInitiative([], true); });
    MF.$$('[data-rpg-table-d20]').forEach(function (button) {
      button.addEventListener('click', function () {
        const sheet = sheets().find(function (entry) { return entry.id === button.getAttribute('data-rpg-table-d20'); });
        if (!sheet) return;
        const dex = Number((sheet.abilities || {}).dex) || 10;
        const mod = Math.floor((dex - 10) / 2);
        const roll = MF.dndRollFormula('1d20' + (mod >= 0 ? '+' + mod : String(mod)));
        if (roll) MF.toast(sheet.name + ': d20', roll.total + ' (' + roll.detail + ')', 'success');
      });
    });

    MF.$$('[data-rpg-die]').forEach(function (button) {
      button.addEventListener('click', function () {
        const count = Number((MF.$('#rpgDiceCount') || {}).value) || 1;
        const mod = Number((MF.$('#rpgDiceMod') || {}).value) || 0;
        const mode = (MF.$('#rpgDiceMode') || {}).value || 'normal';
        const formula = count + 'd' + button.getAttribute('data-rpg-die') + (mod ? (mod > 0 ? '+' + mod : String(mod)) : '');
        rollDice(formula, mode);
      });
    });
    const formulaButton = MF.$('[data-rpg-roll-formula]');
    if (formulaButton) formulaButton.addEventListener('click', function () {
      const input = MF.$('#rpgDiceFormula');
      const mode = (MF.$('#rpgDiceMode') || {}).value || 'normal';
      rollDice(input ? input.value : '1d20', mode);
    });
    const formulaInput = MF.$('#rpgDiceFormula');
    if (formulaInput) formulaInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); const mode = (MF.$('#rpgDiceMode') || {}).value || 'normal'; rollDice(formulaInput.value, mode); }
    });
    const clear = MF.$('[data-rpg-clear-dice]');
    if (clear) clear.addEventListener('click', function () {
      MF.state.diceHistory = [];
      ui().rpgDiceLast = null;
      saveDiceHistory();
      MF.renderCurrentPage({ keepScroll: true });
    });

    const masterMode = MF.$('#rpgMasterMode');
    if (masterMode) masterMode.addEventListener('change', function () {
      const current = table();
      current.role = masterMode.checked ? 'gm' : 'player';
      tableSave();
      MF.renderCurrentPage({ keepScroll: true });
    });

    MF.$$('[data-rpg-role]').forEach(function (button) {
      button.addEventListener('click', function () {
        const t = table();
        t.role = button.getAttribute('data-rpg-role') === 'gm' ? 'gm' : 'player';
        tableSave();
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    const profileInput = MF.$('#rpgTableName');
    const saveProfile = function () {
      const t = table();
      t.profileName = (profileInput && profileInput.value || '').trim().slice(0, 80) || 'Игрок';
      tableSave();
      MF.toast('Имя сохранено', 'За столом вы — ' + t.profileName + '.', 'success');
    };
    const profileButton = MF.$('[data-rpg-save-profile]');
    if (profileButton) profileButton.addEventListener('click', saveProfile);
    if (profileInput) profileInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); saveProfile(); }
    });

    const chatForm = MF.$('#rpgChatForm');
    if (chatForm) chatForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const input = MF.$('#rpgChatInput');
      const text = (input && input.value || '').trim();
      if (!text) return;
      const t = table();
      pushChat({ author: t.profileName, role: t.role, kind: 'text', text: text });
      if (input) input.value = '';
      const box = MF.$('#rpgChat');
      if (box) { box.innerHTML = chatRows(t); box.scrollTop = box.scrollHeight; }
    });
    MF.$$('[data-rpg-chat-die]').forEach(function (button) {
      button.addEventListener('click', function () {
        rollDice('1d' + button.getAttribute('data-rpg-chat-die'), 'normal');
      });
    });

    /* Скрытый бросок мастера */
    MF.$$('[data-rpg-secret-roll]').forEach(function (button) {
      button.addEventListener('click', function () {
        const t = table();
        const sides = Number(button.getAttribute('data-rpg-secret-roll')) || 20;
        const roll = 1 + Math.floor(Math.random() * sides);
        pushChat({ author: t.profileName || 'Мастер', kind: 'roll', secret: true, formula: '1d' + sides, total: roll, detail: 'скрытый бросок' });
        const box = MF.$('#rpgChat');
        if (box) { box.innerHTML = chatRows(t); box.scrollTop = box.scrollHeight; }
      });
    });

    /* Инициатива из фишек на карте: бросаем только за тех, кто стоит на столе */
    MF.$$('[data-table-init-roll]').forEach(function (button) {
      button.addEventListener('click', function () {
        const t = table();
        const tokens = tableTokens();
        if (!tokens.length) {
          MF.toast('На карте нет фишек', 'Откройте карточку героя и нажмите «На стол».', 'info');
          return;
        }
        if (!t.map) {
          MF.toast('Карта не загружена', 'Фишки видны на столе только вместе с картой.', 'info');
          return;
        }
        const enc = reconcileEncounter();
        if (!enc) return;
        tokens.forEach(function (token) {
          let fighter = enc.combatants.find(function (item) { return item.tokenId === token.id; });
          if (!fighter) {
            fighter = fighterForToken(token);
            enc.combatants.push(fighter);
          }
          fighter.name = token.name || fighter.name;
          if (token.sheetId) fighter.sheetId = token.sheetId;
          if (Number(token.maxHp) > 0) {
            fighter.hp = Number(token.hp) || 0;
            fighter.maxHp = Number(token.maxHp) || 0;
          }
          fighter.conditions = (token.conditions || []).slice();
          fighter.acted = false;
          if (MF.rpgRollInitiative) MF.rpgRollInitiative(fighter, true);
        });
        enc.turn = 0;
        if (MF.saveNow) MF.saveNow().catch(function () {});
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    /* Убрать бойца прямо из трекера на столе */
    MF.$$('[data-table-init-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        const enc = MF.rpgEncounter ? MF.rpgEncounter() : null;
        if (!enc) return;
        const id = button.getAttribute('data-table-init-remove');
        enc.combatants = (enc.combatants || []).filter(function (fighter) { return fighter.id !== id; });
        if (enc.turn >= enc.combatants.length) enc.turn = 0;
        if (MF.saveNow) MF.saveNow().catch(function () {});
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    MF.$$('[data-table-init-next]').forEach(function (button) {
      button.addEventListener('click', function () {
        const enc = MF.rpgEncounter ? MF.rpgEncounter() : null;
        if (!enc) return;
        const list = MF.rpgSortedFighters ? MF.rpgSortedFighters(enc) : [];
        if (!list.length) return;
        const current = list[Math.max(0, Math.min(enc.turn, list.length - 1))];
        if (current) current.acted = true;
        const nextIndex = (enc.turn + 1) % list.length;
        if (nextIndex === 0) {
          enc.round += 1;
          enc.combatants.forEach(function (fighter) { fighter.acted = false; });
        }
        enc.turn = nextIndex;
        if (MF.saveNow) MF.saveNow().catch(function () {});
        MF.renderCurrentPage({ keepScroll: true });
      });
    });

    /* Состояние сессии: карта, фишки, бой */
    MF.$$('[data-rpg-session-save]').forEach(function (button) {
      button.addEventListener('click', function () {
        const t = table();
        const enc = MF.rpgEncounter ? MF.rpgEncounter() : null;
        const data = MF.state.data;
        data.rpg.session = {
          at: MF.nowISO(),
          map: t.map || '',
          tokens: JSON.parse(JSON.stringify(t.tokens || [])),
          encounter: enc ? JSON.parse(JSON.stringify(enc)) : null
        };
        if (MF.saveNow) MF.saveNow().catch(function () {});
        MF.toast('Сессия сохранена', 'Карта, фишки и порядок боя запомнены.', 'success');
      });
    });
    MF.$$('[data-rpg-session-load]').forEach(function (button) {
      button.addEventListener('click', function () {
        const data = MF.state.data;
        const session = data.rpg.session;
        if (!session) { MF.toast('Нечего загружать', 'Сначала сохраните сессию.', 'info'); return; }
        const t = table();
        t.map = session.map || t.map;
        t.tokens = JSON.parse(JSON.stringify(session.tokens || []));
        if (session.encounter && data.rpg) data.rpg.encounter = JSON.parse(JSON.stringify(session.encounter));
        if (MF.saveNow) MF.saveNow().catch(function () {});
        MF.renderCurrentPage({ keepScroll: true });
        MF.toast('Сессия загружена', 'Состояние от ' + String(session.at || '').slice(0, 16).replace('T', ' '), 'success');
      });
    });

    const chatBox = MF.$('#rpgChat');
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

    const mapButton = MF.$('[data-rpg-map-upload]');
    if (mapButton) mapButton.addEventListener('click', function () {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = function () {
        const file = input.files && input.files[0];
        if (!file) return;
        readImageFile(file, 1600, function (dataUrl) {
          if (!dataUrl) { MF.toast('Карта не загрузилась', 'Попробуйте PNG или JPG.', 'error'); return; }
          table().map = dataUrl;
          tableSave();
          MF.toast('Карта загружена', 'Игроки увидят её на столе.', 'success');
          MF.renderCurrentPage({ keepScroll: true });
        });
      };
      input.click();
    });

    MF.$$('[data-rpg-share-sheet]').forEach(function (button) {
      button.addEventListener('click', function () {
        const sheet = sheets().find(function (entry) { return entry.id === button.getAttribute('data-rpg-share-sheet'); });
        if (!sheet) return;
        const code = encodeSheet(sheet);
        const done = function () { MF.toast('Код персонажа скопирован', 'Отправьте его в Discord — друг нажмёт «Импорт персонажа».', 'success'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(done).catch(function () { window.prompt('Скопируйте код персонажа', code); });
        } else {
          window.prompt('Скопируйте код персонажа', code);
        }
      });
    });
    const importButton = MF.$('[data-rpg-import-sheet]');
    if (importButton) importButton.addEventListener('click', function () {
      const code = window.prompt('Вставьте код персонажа из Discord:');
      if (!code) return;
      try {
        const sheet = decodeSheet(code);
        sheet.id = MF.uid('dnd');
        sheet.createdAt = new Date().toISOString();
        sheet.updatedAt = sheet.createdAt;
        sheet.portrait = '';
        sheet.kind = sheet.kind === 'monster' ? 'monster' : 'character';
        MF.state.data.dndSheets = MF.state.data.dndSheets || [];
        MF.state.data.dndSheets.push(sheet);
        tableSave();
        MF.toast('Персонаж импортирован', sheet.name + ' появился за столом.', 'success');
        MF.renderCurrentPage({ keepScroll: true });
      } catch (error) {
        MF.toast('Код не подошёл', 'Скопируйте код целиком, без лишних символов.', 'error');
      }
    });

    const addMonster = MF.$('[data-rpg-add-monster]');
    if (addMonster) addMonster.addEventListener('click', function () {
      addMonsterToTable(addMonster.getAttribute('data-rpg-add-monster'));
    });
  };
})();
