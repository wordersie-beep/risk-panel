// Встроенная инструкция: один источник для панели и для PDF.
// kv(a, b) — строка «элемент → что означает».
const kv = (rows) => '<div class="kv">' + rows.map(([a, b]) => '<div><b>' + a + '</b><span>' + b + '</span></div>').join('') + '</div>';
const ul = (items) => '<ul>' + items.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
const ol = (items) => '<ol>' + items.map((x) => '<li>' + x + '</li>').join('') + '</ol>';
const p = (...xs) => xs.map((x) => '<p>' + x + '</p>').join('');
const h3 = (x) => '<h3>' + x + '</h3>';
const warn = (x) => '<div class="hwarn">' + x + '</div>';

export const HELP = {
  ru: {
    title: 'Инструкция', btn: 'Инструкция: как пользоваться панелью', toc: 'Содержание', close: 'Закрыть',
    docTitle: 'Risk Panel для cTrader: руководство', docSub: 'Тестовая версия {v}. Только для демо-счетов.',
    sections: [
      { id: 'what', h: 'Что это и зачем',
        body: p('Risk Panel — панель внутри cTrader. Она делает три вещи.')
          + ol(['<b>Считает объём сделки.</b> Ты задаёшь, сколько готов потерять (например, 1 % счёта) и где стоп. Панель сама считает лот.',
            '<b>Открывает сделку в два касания.</b> Сразу со стопом, целью и, если нужно, трейлингом.',
            '<b>Показывает график и подсказывает по свечам.</b> Входить сейчас или ждать, и в какую сторону: покупка или продажа.'])
          + p('Ещё панель ведёт открытые позиции (безубыток, частичное закрытие) и следит за дневным лимитом убытка.')
          + h3('Чего панель не делает')
          + ul(['Не торгует сама. Каждую сделку открываешь ты.', 'Не видит график cTrader. У панели свой график, таймфрейм выбирается в ней.',
            'Не гарантирует прибыль. Подсказка — это индикатор, а не прогноз.'])
          + warn('Тестовая версия. Только демо-счёт. Объём, стоп и цель каждой сделки проверяй в самом cTrader.') },
      { id: 'open', h: 'Как открыть и первая строка', img: 'top', alt: 'Верх панели: связь, баланс, вкладки, инструмент',
        body: p('В приложении cTrader панель открывается кнопкой плагина внизу вкладки «Трейд» или в обзоре инструмента.')
          + kv([['Зелёная точка «на связи»', 'Панель подключена к cTrader. Красная точка — связи нет.'],
            ['ТЕСТ', 'Это тестовая версия.'], ['?', 'Открывает эту инструкцию.'],
            ['Сумма справа', 'Баланс счёта, по которому панель считает риск.'],
            ['Вход · Скальп · Позиции · День · Сканер · шестерёнка', 'Вкладки панели. Шестерёнка — настройки.']]) },
      { id: 'demo', h: 'Демо или реальный счёт', img: 'demo', alt: 'Плашка с вопросом: демо-счёт или реальный',
        body: p('cTrader на телефоне не сообщает панели, демо это счёт или реальный. Поэтому на каждом новом счёте панель спрашивает тебя и показывает его баланс, чтобы ты не перепутал.')
          + kv([['Демо-счёт', 'Вход открыт. В шапке пометка ТЕСТ.'],
            ['Реальный счёт', 'Вход закрыт, пока в «Настройках» не включено «Разрешить торговлю на реальном счёте». После этого в шапке красная пометка РЕАЛ, сверху постоянное предупреждение, а на кнопке подтверждения написано «реальные деньги».'],
            ['Разрешить вход на реальном счёте', 'Появляется после ответа «Реальный счёт». Одно нажатие, дальше панель не переспрашивает: остаётся красная полоса «РЕАЛЬНЫЙ СЧЁТ».'], ['Ошибся с ответом', '«Настройки» → «Этот счёт ты назвал…» → «Изменить».']])
          + warn('Панель тестовая. На реальном счёте сверяй каждую сделку в cTrader и не пользуйся тем, что не проверил на демо.') },
      { id: 'sym', h: 'Вкладка «Вход»: инструмент',
        body: kv([['Кнопка с названием (EURUSD ▾)', 'Открывает список всех инструментов брокера: разделы «Валюты», «Металлы», «Индексы», «Сырьё», «Крипта» и поиск. Искать можно названием из cTrader или словом на любом языке: золото, gold, нефть, евро, насдак. Русская раскладка тоже понимается: «угк» находит EUR. Звезда в строке добавляет в избранное.'],
          ['☆ / ★', 'Добавляет открытый инструмент в избранное или убирает его.'],
          ['Кнопки под ней (XAUUSD, EURUSD…)', 'Избранные инструменты. Кнопка «+» открывает тот же список, чтобы добавить новые.'],
          ['Два числа справа', 'Цена продажи и цена покупки (bid / ask).'], ['Спред', 'Разница между ними в пунктах: плата за вход.']]) },
      { id: 'chart', h: 'График', img: 'chart', alt: 'Свечной график с кнопками масштаба',
        body: p('Живой свечной график выбранного инструмента на выбранном таймфрейме: последняя свеча движется вместе с ценой. Индикаторы и уровни считаются по свечам, поэтому сами подстраиваются под инструмент и таймфрейм.')
          + kv([['M1 · M5 · M15 · M30 · H1 · H4 · D1', 'Таймфрейм. Он общий для графика и подсказки.'],
            ['Вести пальцем влево или вправо', 'Прокрутка в прошлое и обратно. Панель подгружает до 500 свечей.'],
            ['Щипок двумя пальцами или кнопки − / +', 'Масштаб: дальше или ближе.'],
            ['Касание свечи', 'Сверху появятся её время и цены: O открытие, H максимум, L минимум, C закрытие. Второе касание снимает выбор.'],
            ['Кнопка со стрелками справа от «+»', 'График на весь экран. Таймфрейм можно менять и там. ✕ возвращает обратно.'],
            ['График ▾', 'Сворачивает график, если он мешает.'],
            ['EMA 20/50', 'Жёлтая и синяя линии: скользящие средние, по ним считается подсказка.'],
            ['EMA 200', 'Розовая линия: долгий тренд. Цена выше неё — рынок в целом растёт, ниже — падает.'],
            ['Bollinger', 'Канал вокруг цены (20 свечей, 2 отклонения). Узкий канал — затишье, выход за край — сильное движение.'],
            ['RSI', 'Нижнее окно, RSI 14. Выше 70 — рынок перегрет, ниже 30 — перепродан.'],
            ['Фибоначчи', 'Уровни отката 23.6–78.6 % между максимумом и минимумом того участка, который сейчас на экране. Сдвинул или приблизил график — уровни пересчитались.'],
            ['Уровни', 'Поддержка и сопротивление: ближайшие к цене уровни, от которых рынок разворачивался несколько раз. Число после × — сколько раз. Если уровень за краем экрана, в углу графика написано ↑ или ↓ и его цена.'],
            ['Сигналы', 'Треугольники на графике: прошлые сигналы подсказки. Вверх — покупка, вниз — продажа. Зелёный дошёл до цели, красный до стопа, серый ещё в работе.'],
            ['+ уровень', 'Нажми и коснись графика: появится твоя линия на этой цене. Запоминается для инструмента. «✕ уровни» убирает твои линии.'],
            ['Пунктир с ценой справа', 'Текущая цена продажи (bid).'],
            ['Линии ▲ / ▼, SL и TP', 'Вход, стоп и цель позиций, открытых через панель по этому инструменту.']])
          + p('График строится по ценам продажи (bid). Индикаторы — это подсказки, а не сигналы к сделке.') },
      { id: 'sig', h: 'Подсказка по свечам', img: 'sig', alt: 'Блок подсказки: таймфреймы, плашка ПОКУПКА, кнопка стопа по свечам',
        body: p('Отвечает на вопрос: входить сейчас или ждать, и в какую сторону.')
          + kv([['M1 · M5 · M15 · M30 · H1 · H4 · D1', 'Таймфрейм подсказки и графика.'],
            ['Строка справа «M5 ↑ · M15 → · размах 12 п.»', 'Тренд на выбранном и на старшем таймфрейме: ↑ вверх, ↓ вниз, → тренда нет. Размах — средний размер свечи в пунктах.'],
            ['ПОКУПКА (зелёная)', 'Все условия для покупки выполнены.'], ['ПРОДАЖА (красная)', 'Все условия для продажи выполнены.'],
            ['ЖДАТЬ (серая)', 'Хотя бы одно условие не выполнено. Ниже написано какое и с цифрами: например «тренд идёт 31 св., нужно не больше 12».'], ['ПОЧТИ (серая)', 'Не хватает ровно одного условия. Сигнала ещё нет, но он близко.'],
            ['Настройки → мягкий режим', 'Тренд до 20 свечей и отход цены до 3 размахов вместо 12 и 2. Сигналов больше, ложных тоже. Под проверкой на истории видно, сколько сигналов дал другой режим.'],
            ['Поставить стоп по свечам: N п.', 'Ставит стоп за ближайший минимум (для покупки) или максимум (для продажи). Объём пересчитается сам.']])
          + p('Вкладка «Скальп», карточка «Стакан»: шесть видов на выбор. Две колонки (покупка и продажа по уровням), Глубина (накопленный объём), Профиль (где больше всего, зона 70%), Тепло (карта по времени), Кластеры (тики вниз × вверх), Давление (доля покупателей). Если cTrader прислал заявки брокера, показан настоящий стакан, источник подписан. Если нет, показано по котировкам: сколько секунд цена стояла на уровне. Это след цены, а не лимитные заявки.')
          + p('Подсказка обновляется раз в 20 секунд и при смене инструмента или таймфрейма.')
          + h3('Правило')
          + p('Панель берёт последние 160 свечей и две скользящие средние: быструю (EMA 20) и медленную (EMA 50). <b>ПОКУПКА</b> появляется, когда выполнено всё сразу:')
          + ol(['Быстрая средняя выше медленной, цена выше медленной: тренд вверх.', 'Средние пересеклись не больше 12 свечей назад: тренд только начался.',
            'Цена не убежала от быстрой средней дальше двух размахов свечи.', 'Старший таймфрейм не смотрит вниз.', 'Последняя закрытая свеча растущая.'])
          + p('<b>ПРОДАЖА</b> — то же самое в зеркальную сторону.')
          + h3('Причины «ЖДАТЬ»')
          + kv([['Тренда нет: средние рядом', 'Рынок стоит на месте.'], ['Тренд идёт уже N свечей, начало упущено', 'Вход поздний. Жди отката или нового разворота.'],
            ['Цена далеко убежала от средней', 'Резкий рывок. Вход на вершине рывка часто заканчивается стопом.'],
            ['Старший таймфрейм смотрит в другую сторону', 'Сигнал против более крупного тренда.'], ['Последняя свеча против тренда', 'Жди свечу в сторону тренда.']])
          + h3('Проверка правила на истории')
          + p('Под подсказкой панель пишет, как это правило отработало на свечах, которые сейчас загружены (до 500): сколько было сигналов, сколько дошло до цели и сколько до стопа, и итог в R (R — размер стопа). Вход считается по закрытию сигнальной свечи, стоп по свечам, цель как у тебя в поле «Цель». Новый сигнал не берётся, пока прошлая сделка не закрылась.',
            'Это честная проверка, а не обещание: спред и проскальзывание не учтены, 500 свечей — мало, а рынок меняется. Если итог на твоём инструменте и таймфрейме отрицательный, подсказке там лучше не доверять.')
          + h3('Звук при смене подсказки')
          + p('Пока панель открыта, она проверяет подсказку раз в 20 секунд. Когда «ЖДАТЬ» сменилось на «ПОКУПКА» или «ПРОДАЖА», звучит сигнал и появляется сообщение. Выключается в «Настройках». В беззвучном режиме телефона звука не будет. Когда панель закрыта, она ничего не проверяет.')
          + h3('Стоп по свечам')
          + p('Стоп ставится за минимум или максимум последних 10 свечей с запасом в четверть размаха, и не ближе одного размаха. На золоте в резкий день это 90–100 пунктов, и это нормально: панель уменьшит лот, а риск в деньгах останется тем же.')
          + warn('Правило простое и на истории не проверялось. Убыточные сигналы будут. Решение о сделке всегда твоё.') },
      { id: 'calc', h: 'Риск, стоп, цель и кнопки входа', img: 'calc', alt: 'Риск, стоп, цель, тип ордера, объём и кнопки ПРОДАТЬ и КУПИТЬ',
        body: kv([['Риск на сделку: % / EUR', 'Сколько готов потерять в одной сделке: в процентах от баланса или суммой.'],
          ['0.25 % · 0.5 % · 1 % · 2 %', 'Быстрый выбор риска.'], ['Стоп, пунктов (− / +)', 'Расстояние до стопа. Справа то же в цене.'],
          ['Цель: нет · 1R · 1.5R · 2R · 3R · п. · трейлинг', 'Под каждой кнопкой написано, сколько денег даст эта цель при текущем объёме (без комиссии брокера). R — размер стопа. 2R значит цель вдвое дальше стопа. «п.» — задать цель в пунктах. «трейлинг» — без цели: сделку закрывает стоп, который идёт за ценой на расстоянии стопа.'],
          ['Рынок', 'Вход сразу по текущей цене.'], ['Лимит', 'Отложенный вход по цене лучше текущей.'], ['Стоп-ордер', 'Отложенный вход на пробой, по цене хуже текущей.'],
          ['Трейлинг-стоп', 'Стоп сам идёт за ценой, когда сделка в плюсе.'],
          ['Объём, лот', 'Лот, который посчитала панель. Округляется вниз.'], ['Риск', 'Сколько потеряешь, если сработает стоп.'], ['Цель', 'Сколько получишь, если цена дойдёт до цели.'],
          ['Красно-зелёная линейка', 'Стоп и цель в одном масштабе: красная часть — расстояние до стопа, зелёная — до цели. Под ней соотношение, например 1 : 2.'],
          ['ПРОДАТЬ / КУПИТЬ', 'Открывают сделку. Под надписью цена входа.']])
          + h3('Два нажатия')
          + p('Первое нажатие — кнопка желтеет и пишет «Нажми ещё раз» с объёмом. Второе нажатие в течение 4 секунд — ордер уходит. Не нажал — кнопка вернётся обратно. Это защита от случайного касания.')
          + h3('Когда кнопки серые')
          + ul(['Не подтверждён демо-счёт (жёлтая плашка сверху).', 'Достигнут дневной лимит убытка.', 'Рынок закрыт или нет цены.',
            'Стоп слишком широкий для твоего риска. Панель предложит два выхода: сузить стоп до подходящего или войти минимальным лотом с большим риском. Сколько это в деньгах и в процентах счёта, написано на кнопке.']) },
      { id: 'pend', h: 'Отложенные ордера',
        body: p('Отложенный ордер ждёт, пока цена дойдёт до твоего уровня, и открывает сделку сам, даже если панель закрыта.')
          + ol(['Выбери «Лимит» или «Стоп-ордер».', 'Задай цену входа: коснись нужного уровня на графике, подвинь кнопками − / + (шаг один пункт) или впиши.',
            'Панель сама напишет, что получится, и оставит активной одну кнопку.', 'Нажми её два раза.'])
          + kv([['Лимит ниже текущей цены', 'Покупка: вход на откате вниз.'], ['Лимит выше текущей цены', 'Продажа: вход на откате вверх.'],
            ['Стоп-ордер выше текущей цены', 'Покупка на пробой вверх.'], ['Стоп-ордер ниже текущей цены', 'Продажа на пробой вниз.'],
            ['Жёлтая линия «вход» на графике', 'Цена будущего входа. Красная и зелёная линии рядом — стоп и цель этой сделки.']])
          + p('Поставленный ордер появляется во вкладке «Позиции» в списке «Отложенные ордера», там же кнопка «Отменить». Панель помнит свои ордера и после закрытия, но не знает, что с ними случилось за это время, поэтому помечает их и просит сверить с cTrader. У такого ордера есть кнопка «Убрать из списка»: она ничего не отменяет, только убирает строку. Ордера, поставленные не через панель, она не видит.') },
      { id: 'confirm', h: 'Как выглядит подтверждение', img: 'confirm', alt: 'Кнопка КУПИТЬ после первого нажатия: «Нажми ещё раз»',
        body: p('После второго нажатия внизу появится сообщение «Ордер отправлен». Открой позицию в cTrader и сверь лот, стоп и цель.') },
      { id: 'scalp', h: 'Вкладка «Скальп»',
        body: p('Для быстрой торговли на секундах и минутах. Экран сделан спокойным: строки и кнопки стоят на месте, цифры обновляются раз в секунду.')
          + kv([['График тиков', 'Каждая смена цены за последние 30 секунд — 5 минут. Зелёная линия — цена покупки, оранжевая — цена продажи, серая полоса между ними — спред. Шкала привязана к круглым ценам и не дёргается.'],
            ['Лестница цен', '11 строк с ценами, которые не двигаются. По ним ходят отметки «продажа» и «покупка». Серая полоса показывает, на каких уровнях цена провела больше времени. Справа пометки «макс», «сред», «мин» за выбранное время. Лестница сдвигается сама, только когда цена подходит к краю; кнопка «Центр» ставит цену в середину.'],
            ['Стакан брокера', 'Появляется, только если cTrader передаёт панели уровни и объёмы. На форексе и CFD это цены поставщиков брокера, а не заявки других трейдеров.'],
            ['Лента по секундам', 'Одна строка на секунду: время, цены, на сколько пунктов сдвинулась цена и сколько было тиков.'],
            ['Спред сейчас, средний и максимальный', 'Сколько стоит вход прямо сейчас и сколько он стоил за минуту.'],
            ['Тиков за 10 секунд', 'Скорость рынка. Мало тиков — рынок стоит.'],
            ['Строка про спред и стоп', 'Какую часть твоего стопа съедает спред. Больше 30 % — стоп слишком короткий для этого инструмента.'],
            ['Минимум · Средняя · Максимум', 'Три цены за выбранное время. Средняя считается по времени: сколько цена простояла на каждом уровне. Точка на полосе показывает, где цена сейчас: у минимума, в середине или у максимума.'],
            ['Вход в одно касание', 'Включён по умолчанию только на этой вкладке: ПРОДАТЬ и КУПИТЬ сразу отправляют рыночный ордер с риском, стопом и целью со вкладки «Вход». После входа кнопки на полторы секунды выключаются, чтобы не отправить два ордера. На остальных вкладках остаётся два нажатия.']])
          + warn('Одно касание не спрашивает подтверждения: случайное нажатие откроет сделку. Скальпинг — самая дорогая манера торговли: спред и комиссия платятся в каждой сделке. Сначала проверь на демо, что после них остаётся плюс.') },
      { id: 'pos', h: 'Вкладка «Позиции»', img: 'pos', alt: 'Открытая позиция с кнопками управления',
        body: p('Сделки, открытые через панель. В строке: инструмент, направление, лот и текущий результат. Ниже цена входа, стоп (SL) и цель (TP).')
          + kv([['Безубыток', 'Переносит стоп на цену входа с небольшим запасом. Работает, когда цена уже прошла в плюс.'],
            ['25 % · 50 % · 75 %', 'Закрывает часть позиции, остаток продолжает работать.'], ['Трейл', 'Включает или выключает трейлинг-стоп. Зелёная рамка — включён.'],
            ['Стоп / цель', 'Открывает два поля: новый стоп и новая цель. Затем «Сохранить».'], ['Закрыть', 'Закрывает позицию целиком. Два нажатия.'],
            ['Закрыть все позиции', 'Появляется, когда позиций больше одной. Два нажатия.'], ['Отменить', 'Снимает отложенный ордер.']])
          + p('После перезапуска панель снова показывает открытые позиции: свои она помнит, остальные находит по истории сделок за 7 дней. Точный стоп таких позиций она не знает (он мог сдвинуться), поэтому оставляет для них только закрытие и частичное закрытие. Стоп и цель меняй в cTrader.') },
      { id: 'day', h: 'Вкладка «День»', img: 'day', alt: 'Результат дня и полоска дневного лимита',
        body: kv([['Результат дня', 'Закрытые сделки плюс открытые, в деньгах и в процентах.'], ['Закрыто', 'Итог сделок, которые уже закрылись сегодня.'],
          ['Плавающий', 'Текущий результат открытых позиций.'], ['Сделок', 'Сколько сделок закрыто за день.'], ['Плюс / минус', 'Сколько прибыльных и сколько убыточных.'],
          ['Дневной лимит убытка', 'Больше этой суммы за день терять нельзя. Полоска: зелёная, с 70 % жёлтая, на 100 % красная.'], ['Обновить', 'Запрашивает данные заново.']])
          + p('При достижении лимита кнопки входа выключаются до конца дня. Открытые позиции панель не закрывает. Лимит действует только на вход через панель.',
            'День считается с полуночи по времени телефона. В итог попадают все закрытые сделки счёта, в том числе открытые не через панель.') },
      { id: 'scan', h: 'Вкладка «Сканер»', img: 'scan', alt: 'Таблица сигналов по избранным инструментам',
        body: p('Показывает, где сейчас есть сигнал, чтобы не перебирать инструменты вручную.')
          + kv([['Строки', 'Избранные инструменты (до 12).'], ['Столбцы', 'Таймфреймы. Строка M1 · M5 · … · D1 над таблицей: нажатие добавляет таймфрейм в таблицу или убирает.'],
            ['Зелёная ▲', 'По правилу подсказки сейчас ПОКУПКА.'], ['Красная ▼', 'Сейчас ПРОДАЖА.'],
            ['Серые ↑ ↓ →', 'Сигнала нет. Стрелка показывает тренд: вверх, вниз или его нет.'],
            ['Нажатие на клетку', 'Открывает этот инструмент на этом таймфрейме во вкладке «Вход».'],
            ['Обновить', 'Проверяет всё заново. На 6 инструментов уходит примерно 10–30 секунд.']])
          + p('Сканер обновляется при открытии вкладки (если данным больше трёх минут) и по кнопке. Сам по себе в фоне он не работает.') },
      { id: 'set', h: 'Вкладка «Настройки»', img: 'set', alt: 'Настройки панели',
        body: kv([['Инструкция', 'Открывает это руководство.'], ['Язык: RU / EN', 'Язык панели.'], ['Дневной лимит, % от баланса', 'Размер дневного лимита. 0 выключает лимит.'],
          ['Закрывать вход с панели при достижении лимита', 'Выключает кнопки входа, когда лимит достигнут.'],
          ['Максимум лотов на сделку', 'Потолок объёма. Защита от опечатки в стопе или риске.'], ['Запас безубытка, пунктов', 'На сколько пунктов в плюс ставится стоп кнопкой «Безубыток».'],
          ['Подтверждать вход вторым нажатием', 'Два нажатия на КУПИТЬ и ПРОДАТЬ. Лучше не выключать.'], ['Звук и сообщение при смене подсказки', 'Сигнал, когда подсказка стала ПОКУПКА или ПРОДАЖА. Работает, пока панель открыта.'],
          ['Разрешить торговлю на реальном счёте', 'В тестовой версии не включай.'],
          ['Избранные инструменты', 'Кнопка «Выбрать инструменты» открывает список со звёздами. Имена берутся из cTrader, вписывать руками ничего не нужно.'],
          ['Скопировать диагностику', 'Копирует технические сведения для разработчика. Имени, почты и номера счёта там нет.']]) },
      { id: 'flow', h: 'Порядок действий',
        body: h3('Вход')
          + ol(['В панели выбери инструмент и таймфрейм.', 'Посмотри на график сам: в панели или в cTrader.',
            'Прочитай подсказку. ЖДАТЬ — по правилу это не момент для входа.',
            'ПОКУПКА или ПРОДАЖА, и ты согласен с графиком: поставь риск (для начала 0.25–0.5 %), нажми «Поставить стоп по свечам», цель оставь 2R.',
            'Проверь строку «Объём · Риск · Цель».', 'Нажми КУПИТЬ или ПРОДАТЬ два раза.', 'Сверь позицию в cTrader.'])
          + h3('Выход')
          + p('Сделка закроется сама по стопу или по цели. Вручную есть три хода:')
          + ul(['<b>В плюсе, хочешь подстраховаться:</b> «Безубыток».', '<b>Хочешь забрать часть прибыли:</b> «50 %».', '<b>Тренд продолжается:</b> «Трейл», стоп пойдёт за ценой.'])
          + h3('Почему сделка может закрыться за секунды')
          + p('Стоп слишком близко. 20 пунктов на золоте — это 2 $, столько золото проходит за минуту. Ставь стоп по свечам: он шире, лот меньше, а риск в деньгах тот же.')
          + h3('Пример расчёта')
          + p('Счёт 1 000 €, риск 1 %, золото, стоп 20 пунктов. 1 % = 10 € ≈ 10,8 $. Стоп 20 пунктов = 2 $ на унцию. 10,8 : 2 = 5,4 унции, вниз до 5 унций = <b>0.05 лота</b>. Риск по факту ≈ 9,24 €, цель 2R ≈ 18,49 €.') },
      { id: 'limits', h: 'Ограничения и если что-то не так',
        body: ul(['Версия тестовая. На реальном счёте панель работает только после твоего явного разрешения.',
          'Пока панель закрыта, она ничего не делает. Стоп, цель и трейлинг при этом работают: их исполняет cTrader.',
          'Реальная цена исполнения может отличаться от расчётной (проскальзывание), и убыток бывает больше планового.'])
          + kv([['Прочерки вместо баланса и цены', 'Закрой панель и открой снова. Не помогло — перезапусти cTrader.'],
            ['«Нет связи с cTrader»', 'Панель открыта в обычном браузере. Открывай её как плагин внутри cTrader.'],
            ['Кнопки входа серые', 'Причина написана на жёлтой плашке сверху или под объёмом.'], ['«cTrader не отдал свечи»', 'Подожди 20 секунд или смени таймфрейм.'],
            ['Красное сообщение «Ошибка»', 'Сделай скриншот, проверь позицию в cTrader, пришли диагностику.'],
            ['Стоп или цель не совпадают с cTrader', 'Верь cTrader. Пришли оба скриншота и диагностику.']]) },
    ],
  },
  en: {
    title: 'Guide', btn: 'Guide: how to use the panel', toc: 'Contents', close: 'Close',
    docTitle: 'Risk Panel for cTrader: user guide', docSub: 'Test build {v}. Demo accounts only.',
    sections: [
      { id: 'what', h: 'What it is and why',
        body: p('Risk Panel is a panel inside cTrader. It does three things.')
          + ol(['<b>Sizes the trade.</b> You set how much you are ready to lose (for example 1% of the account) and where the stop is. The panel works out the lot size.',
            '<b>Opens the trade in two taps.</b> With stop, target and, if you want, a trailing stop already attached.',
            '<b>Shows a chart and gives a candle hint.</b> Enter now or wait, and which side: buy or sell.'])
          + p('It also manages open positions (break-even, partial close) and watches a daily loss limit.')
          + h3('What the panel does not do')
          + ul(['It does not trade by itself. You open every trade.', 'It does not see the cTrader chart. The panel has its own chart, and you pick the timeframe in it.',
            'It does not guarantee profit. The hint is an indicator, not a forecast.'])
          + warn('Test build. Demo accounts only. Verify the volume, stop and target of every trade in cTrader itself.') },
      { id: 'open', h: 'Opening the panel and the top row', img: 'top', alt: 'Top of the panel: connection, balance, tabs, symbol',
        body: p('In the cTrader app the panel opens from the plugin button at the bottom of the Trade tab or in the symbol overview.')
          + kv([['Green dot “connected”', 'The panel is linked to cTrader. A red dot means no link.'],
            ['BETA', 'This is a test build.'], ['?', 'Opens this guide.'],
            ['Amount on the right', 'Account balance used for the risk calculation.'],
            ['Entry · Scalp · Positions · Day · Scanner · gear', 'The tabs. The gear is Settings.']]) },
      { id: 'demo', h: 'Demo or live account', img: 'demo', alt: 'Banner asking whether the account is demo or live',
        body: p('cTrader on a phone does not tell the panel whether the account is demo or live. So on every new account the panel asks you and shows the balance, so you do not mix them up.')
          + kv([['Demo account', 'Entries are open. The header shows BETA.'],
            ['Live account', 'Entries stay blocked until “Allow trading on a live account” is turned on in Settings. After that the header shows a red LIVE tag, a permanent warning stays at the top and the confirm button says “real money”.'],
            ['Allow entries on the live account', 'Appears after you answer Live account. One tap, then the panel stops asking: only the red LIVE ACCOUNT strip stays.'], ['Answered wrong', 'Settings → “You named this account…” → Change.']])
          + warn('The panel is a test build. On a live account verify every trade in cTrader and do not use anything you have not tried on demo.') },
      { id: 'sym', h: 'Entry tab: the symbol',
        body: kv([['Button with the name (EURUSD ▾)', 'Opens the list of all broker symbols: Forex, Metals, Indices, Commodities, Crypto sections and a search. Search by the cTrader name or by a word in any language: gold, oil, euro, nasdaq. The star in a row adds it to favourites.'],
          ['☆ / ★', 'Adds the open symbol to favourites or removes it.'],
          ['Buttons below (XAUUSD, EURUSD…)', 'Favourite symbols. The “+” button opens the same list to add more.'],
          ['Two numbers on the right', 'Sell price and buy price (bid / ask).'], ['Spread', 'The gap between them in pips: the cost of entry.']]) },
      { id: 'chart', h: 'Chart', img: 'chart', alt: 'Candlestick chart with zoom buttons',
        body: p('A live candlestick chart of the chosen symbol on the chosen timeframe: the last candle moves with the price. Indicators and levels are calculated from the candles, so they adapt to the symbol and timeframe.')
          + kv([['M1 · M5 · M15 · M30 · H1 · H4 · D1', 'Timeframe. Shared by the chart and the hint.'],
            ['Drag left or right', 'Scroll into the past and back. The panel loads up to 500 candles.'],
            ['Pinch with two fingers or the − / + buttons', 'Zoom out or in.'],
            ['Tap a candle', 'Its time and prices appear at the top: O open, H high, L low, C close. Tap again to clear.'],
            ['Arrows button next to “+”', 'Full-screen chart. You can change the timeframe there too. ✕ goes back.'],
            ['Chart ▾', 'Collapses the chart if it is in the way.'],
            ['EMA 20/50', 'Yellow and blue lines: moving averages the hint is calculated from.'],
            ['EMA 200', 'Pink line: the long trend. Price above it means the market is rising overall, below it falling.'],
            ['Bollinger', 'A channel around price (20 candles, 2 deviations). A narrow channel means a quiet market, a break outside means a strong move.'],
            ['RSI', 'Lower pane, RSI 14. Above 70 the market is overbought, below 30 oversold.'],
            ['Fibonacci', 'Retracement levels 23.6–78.6% between the high and low of the part of the chart on screen. Scroll or zoom and they recalculate.'],
            ['Levels', 'Support and resistance: the levels nearest to price where the market turned several times. The number after × is how many. If a level is off screen, a ↑ or ↓ note with its price is shown in the corner.'],
            ['Signals', 'Triangles on the chart: past hint signals. Up is a buy, down is a sell. Green reached the target, red hit the stop, grey is still open.'],
            ['+ level', 'Tap it, then tap the chart: your own line appears at that price. Saved per symbol. “✕ levels” removes your lines.'],
            ['Dashed line with a price on the right', 'Current sell price (bid).'],
            ['Lines ▲ / ▼, SL and TP', 'Entry, stop and target of positions opened through the panel on this symbol.']])
          + p('The chart is built from sell prices (bid). Indicators are hints, not trade signals.') },
      { id: 'sig', h: 'Candle hint', img: 'sig', alt: 'Hint block: timeframes, BUY badge, candle stop button',
        body: p('Answers one question: enter now or wait, and which side.')
          + kv([['M1 · M5 · M15 · M30 · H1 · H4 · D1', 'Timeframe of the hint and the chart.'],
            ['Line on the right “M5 ↑ · M15 → · range 12 pips”', 'Trend on the chosen and the higher timeframe: ↑ up, ↓ down, → no trend. Range is the average candle size in pips.'],
            ['BUY (green)', 'All buy conditions are met.'], ['SELL (red)', 'All sell conditions are met.'],
            ['WAIT (grey)', 'At least one condition is not met. The reason is written below with numbers, e.g. "trend is 31 bars old, need 12 at most".'], ['ALMOST (grey)', 'Exactly one condition is missing. No signal yet, but it is close.'],
            ['Settings → soft mode', 'Trend up to 20 bars and price up to 3 ranges away, instead of 12 and 2. More signals, more false ones. Under the history check you see how many signals the other mode gave.'],
            ['Set stop from candles: N pips', 'Puts the stop behind the nearest low (for a buy) or high (for a sell). The volume is recalculated.']])
          + p('Scalp tab, Order book card: six views to choose from. Two columns (buy and sell by level), Depth (cumulative volume), Profile (where most, 70% zone), Heat (map over time), Clusters (down x up ticks), Pressure (share of buyers). If cTrader sends the broker order book, the real book is shown and the source is labelled. If not, it is drawn from quotes: how many seconds price stood at a level. That is price trace, not limit orders.')
          + p('The hint refreshes every 20 seconds and when you change the symbol or timeframe.')
          + h3('The rule')
          + p('The panel takes the last 160 candles and two moving averages: fast (EMA 20) and slow (EMA 50). <b>BUY</b> appears only when all of this is true:')
          + ol(['The fast average is above the slow one and price is above the slow one: uptrend.', 'The averages crossed no more than 12 candles ago: the trend has just started.',
            'Price is not further than two average candle ranges from the fast average.', 'The higher timeframe is not pointing down.', 'The last closed candle is rising.'])
          + p('<b>SELL</b> is the mirror image.')
          + h3('Reasons for WAIT')
          + kv([['No trend: the averages are close', 'The market is going nowhere.'], ['The trend has run for N candles, the start is missed', 'Late entry. Wait for a pullback or a new reversal.'],
            ['Price has run far from the average', 'A sharp spike. Entering at the top of a spike often ends at the stop.'],
            ['The higher timeframe points the other way', 'The signal is against the bigger trend.'], ['The last candle is against the trend', 'Wait for a candle in the trend direction.']])
          + h3('Rule check on history')
          + p('Under the hint the panel shows how this rule performed on the candles currently loaded (up to 500): how many signals there were, how many reached the target and how many hit the stop, and the result in R (R is the stop size). Entry is at the close of the signal candle, the stop is the candle stop, the target is the one in your Target field. No new signal is taken until the previous trade has closed.',
            'This is an honest check, not a promise: spread and slippage are not included, 500 candles is a small sample and markets change. If the result on your symbol and timeframe is negative, do not trust the hint there.')
          + h3('Sound when the hint changes')
          + p('While the panel is open it rechecks the hint every 20 seconds. When WAIT turns into BUY or SELL you get a sound and a message. Turn it off in Settings. With the phone on silent there is no sound. When the panel is closed it checks nothing.')
          + h3('Stop by candles')
          + p('The stop goes behind the low or high of the last 10 candles plus a quarter of the range, and never closer than one range. On gold on a fast day that can be 90–100 pips, and that is fine: the panel cuts the lot size and the money at risk stays the same.')
          + warn('The rule is simple and has not been tested on history. Losing signals will happen. The decision is always yours.') },
      { id: 'calc', h: 'Risk, stop, target and the entry buttons', img: 'calc', alt: 'Risk, stop, target, order type, volume and the SELL and BUY buttons',
        body: kv([['Risk per trade: % / EUR', 'How much you accept to lose on one trade: percent of balance or a fixed amount.'],
          ['0.25% · 0.5% · 1% · 2%', 'Quick risk presets.'], ['Stop, pips (− / +)', 'Distance to the stop. The same in price is shown on the right.'],
          ['Target: none · 1R · 1.5R · 2R · 3R · pips · trailing', 'Under each button is the money this target gives at the current volume (before broker commission). R is the stop size. 2R means the target is twice as far as the stop. “pips” sets the target in pips. “trailing” means no target: the trade is closed by a stop that follows price at the stop distance.'],
          ['Market', 'Enter now at the current price.'], ['Limit', 'Pending entry at a better price.'], ['Stop order', 'Pending breakout entry at a worse price.'],
          ['Trailing stop', 'The stop follows price once the trade is in profit.'],
          ['Volume, lots', 'The lot size the panel calculated. Rounded down.'], ['Risk', 'What you lose if the stop is hit.'], ['Target', 'What you gain if price reaches the target.'],
          ['Red and green ruler', 'Stop and target on one scale: the red part is the distance to the stop, the green part to the target. The ratio is below it, for example 1 : 2.'],
          ['SELL / BUY', 'Open the trade. The entry price is under the label.']])
          + h3('Two taps')
          + p('First tap: the button turns yellow and says “Tap again” with the volume. Second tap within 4 seconds: the order is sent. No second tap: the button resets. This protects against an accidental touch.')
          + h3('When the buttons are grey')
          + ul(['The demo account is not confirmed (yellow banner at the top).', 'The daily loss limit is reached.', 'The market is closed or there is no price.',
            'The stop is too wide for your risk. The panel offers two ways out: narrow the stop to one that fits, or enter with the minimum lot at a higher risk. The button states that risk in money and as a percentage of the account.']) },
      { id: 'pend', h: 'Pending orders',
        body: p('A pending order waits until price reaches your level and opens the trade by itself, even when the panel is closed.')
          + ol(['Choose Limit or Stop order.', 'Set the entry price: tap the level on the chart, nudge it with − / + (one pip per tap) or type it.',
            'The panel tells you what the order will be and leaves one button active.', 'Tap that button twice.'])
          + kv([['Limit below the current price', 'Buy: entry on a pullback down.'], ['Limit above the current price', 'Sell: entry on a pullback up.'],
            ['Stop order above the current price', 'Buy on a breakout up.'], ['Stop order below the current price', 'Sell on a breakout down.'],
            ['Yellow “entry” line on the chart', 'The future entry price. The red and green lines next to it are the stop and target of that trade.']])
          + p('The order appears on the Positions tab under “Pending orders”, with a Cancel button. The panel remembers its own orders after it is closed, but it cannot know what happened to them meanwhile, so it marks them and asks you to check cTrader. Such an order has a “Remove from list” button: it cancels nothing, it only removes the row. Orders placed outside the panel are not shown.') },
      { id: 'confirm', h: 'What the confirmation looks like', img: 'confirm', alt: 'BUY button after the first tap: “Tap again”',
        body: p('After the second tap a message “Order sent” appears at the bottom. Open the position in cTrader and compare lot, stop and target.') },
      { id: 'scalp', h: 'Scalp tab',
        body: p('For fast trading on seconds and minutes. The screen is kept calm: rows and buttons stay in place, numbers refresh once a second.')
          + kv([['Tick chart', 'Every price change over the last 30 seconds to 5 minutes. The green line is the buy price, the orange one the sell price, the grey band between them is the spread. The scale snaps to round prices and does not twitch.'],
            ['Price ladder', '11 rows with prices that do not move. The sell and buy marks travel across them. The grey bar shows the levels where price spent more time. On the right: high, avg and low for the chosen time. The ladder shifts by itself only when price nears the edge; Centre puts price back in the middle.'],
            ['Broker order book', 'Shown only if cTrader sends levels and sizes to the panel. In forex and CFDs these are the broker’s liquidity providers’ prices, not other traders’ orders.'],
            ['Tape by second', 'One row per second: time, prices, how many pips price moved and how many ticks there were.'],
            ['Spread now, average and max', 'What entering costs right now and what it cost over the last minute.'],
            ['Ticks in 10 seconds', 'Market speed. Few ticks means the market is standing still.'],
            ['Spread versus stop line', 'What share of your stop the spread takes. Over 30% means the stop is too short for this symbol.'],
            ['Low · Average · High', 'Three prices for the chosen time. The average is time-weighted: how long price stayed at each level. The dot on the bar shows where price is now.'],
            ['One-tap entry', 'On by default on this tab only: SELL and BUY send a market order at once with the risk, stop and target from the Entry tab. After an entry the buttons switch off for a second and a half so two orders are not sent. Other tabs keep two taps.']])
          + warn('One tap asks for no confirmation: an accidental tap opens a trade. Scalping is the most expensive way to trade: you pay spread and commission on every trade. Check on demo first that something is left after them.') },
      { id: 'pos', h: 'Positions tab', img: 'pos', alt: 'Open position with its control buttons',
        body: p('Trades opened through the panel. The row shows symbol, side, lots and current result. Below: entry price, stop (SL) and target (TP).')
          + kv([['Break-even', 'Moves the stop to the entry price with a small buffer. Works once price is already in profit.'],
            ['25% · 50% · 75%', 'Closes part of the position, the rest keeps running.'], ['Trail', 'Turns the trailing stop on or off. Green frame means on.'],
            ['Stop / target', 'Opens two fields: new stop and new target. Then Save.'], ['Close', 'Closes the whole position. Two taps.'],
            ['Close all positions', 'Appears when there is more than one position. Two taps.'], ['Cancel', 'Removes a pending order.']])
          + p('After a restart the panel shows open positions again: it remembers its own and finds the others in the last 7 days of deal history. It does not know their exact stop (it may have moved), so for them it offers only close and partial close. Change stop and target in cTrader.') },
      { id: 'day', h: 'Day tab', img: 'day', alt: 'Day result and the daily limit bar',
        body: kv([['Day result', 'Closed trades plus open ones, in money and in percent.'], ['Closed', 'Result of trades already closed today.'],
          ['Floating', 'Current result of open positions.'], ['Trades', 'Number of trades closed today.'], ['Wins / losses', 'How many winners and losers.'],
          ['Daily loss limit', 'The most you allow yourself to lose in a day. The bar is green, yellow from 70%, red at 100%.'], ['Refresh', 'Requests the data again.']])
          + p('When the limit is reached the entry buttons are disabled until the end of the day. The panel does not close open positions. The limit applies only to entries made through the panel.',
            'The day starts at midnight, phone time. The total includes all closed trades on the account, also those opened outside the panel.') },
      { id: 'scan', h: 'Scanner tab', img: 'scan', alt: 'Signal table for favourite symbols',
        body: p('Shows where a signal is active right now, so you do not have to flip through symbols by hand.')
          + kv([['Rows', 'Favourite symbols (up to 12).'], ['Columns', 'Timeframes. The M1 · M5 · … · D1 row above the table: a tap adds a timeframe to the table or removes it.'],
            ['Green ▲', 'The hint rule says BUY now.'], ['Red ▼', 'SELL now.'],
            ['Grey ↑ ↓ →', 'No signal. The arrow shows the trend: up, down or none.'],
            ['Tap a cell', 'Opens that symbol on that timeframe on the Entry tab.'],
            ['Refresh', 'Checks everything again. Six symbols take roughly 10–30 seconds.']])
          + p('The scanner refreshes when you open the tab (if the data is older than three minutes) and on the button. It does not run in the background.') },
      { id: 'set', h: 'Settings tab', img: 'set', alt: 'Panel settings',
        body: kv([['Guide', 'Opens this guide.'], ['Language: RU / EN', 'Panel language.'], ['Daily limit, % of balance', 'Size of the daily limit. 0 turns it off.'],
          ['Block panel entries when the limit is hit', 'Disables the entry buttons once the limit is hit.'],
          ['Max lots per trade', 'Volume ceiling. Protects against a typo in the stop or risk.'], ['Break-even offset, pips', 'How many pips into profit the Break-even button puts the stop.'],
          ['Confirm entry with a second tap', 'Two taps on BUY and SELL. Better keep it on.'], ['Sound and message when the hint changes', 'An alert when the hint becomes BUY or SELL. Works while the panel is open.'],
          ['Allow trading on a live account', 'Do not enable in the test build.'],
          ['Favourite symbols', 'The Choose symbols button opens the list with stars. Names come from cTrader, nothing to type by hand.'],
          ['Copy diagnostics', 'Copies technical details for the developer. No name, e-mail or account number inside.']]) },
      { id: 'flow', h: 'Step by step',
        body: h3('Entry')
          + ol(['In the panel pick the symbol and the timeframe.', 'Look at the chart yourself: in the panel or in cTrader.',
            'Read the hint. WAIT means the rule sees no entry now.',
            'BUY or SELL, and you agree with the chart: set the risk (start with 0.25–0.5%), tap “Set stop from candles”, keep the target at 2R.',
            'Check the “Volume · Risk · Target” row.', 'Tap BUY or SELL twice.', 'Compare the position in cTrader.'])
          + h3('Exit')
          + p('The trade closes by itself at the stop or the target. Three manual moves:')
          + ul(['<b>In profit and want insurance:</b> Break-even.', '<b>Want to bank part of the profit:</b> 50%.', '<b>The trend goes on:</b> Trail, the stop follows price.'])
          + h3('Why a trade can close within seconds')
          + p('The stop is too close. 20 pips on gold is $2, gold moves that much in a minute. Use the candle stop: it is wider, the lot is smaller, the money at risk is the same.')
          + h3('Worked example')
          + p('Account €1,000, risk 1%, gold, stop 20 pips. 1% = €10 ≈ $10.8. A 20-pip stop = $2 per ounce. 10.8 : 2 = 5.4 oz, rounded down to 5 oz = <b>0.05 lots</b>. Actual risk ≈ €9.24, 2R target ≈ €18.49.') },
      { id: 'limits', h: 'Limits and troubleshooting',
        body: ul(['This is a test build. On a live account the panel works only after your explicit permission.',
          'While the panel is closed it does nothing. Stop, target and trailing keep working: cTrader executes them.',
          'The real fill price can differ from the calculated one (slippage), so a loss can be larger than planned.'])
          + kv([['Dashes instead of balance and price', 'Close the panel and open it again. If that fails, restart cTrader.'],
            ['“No connection to cTrader”', 'The panel is open in a normal browser. Open it as a plugin inside cTrader.'],
            ['Entry buttons are grey', 'The reason is on the yellow banner at the top or under the volume.'], ['“cTrader did not return candles”', 'Wait 20 seconds or change the timeframe.'],
            ['Red “Error” message', 'Take a screenshot, check the position in cTrader, send diagnostics.'],
            ['Stop or target differ from cTrader', 'Trust cTrader. Send both screenshots and diagnostics.']]) },
    ],
  },
};

export function helpToc(lang) {
  const H = HELP[lang] || HELP.en;
  return H.sections.map((s) => '<button class="chip" data-go="h-' + s.id + '">' + s.h + '</button>').join('');
}
export function helpHtml(lang, base) {
  const H = HELP[lang] || HELP.en;
  return H.sections.map((s) => '<section id="h-' + s.id + '"><h2>' + s.h + '</h2>'
    + (s.img ? '<img loading="lazy" src="' + (base || 'help/') + lang + '-' + s.img + '.png" alt="' + s.alt + '">' : '') + s.body + '</section>').join('');
}
