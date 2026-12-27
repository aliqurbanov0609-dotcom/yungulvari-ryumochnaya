# Yungulvari

Консоль занимает весь вертикальный кадр, стоит по центру на чёрном фоне и подстраивается под размер экрана целиком.
Кнопки нарисованы в самих видео, а поверх них лежат невидимые нажимаемые зоны, которые масштабируются вместе с картинкой.
Три анимации

Заставка запускается сама при открытии, доигрывает до конца и замирает на последнем кадре. Пока она идёт, кнопка «A» всегда должна работать и выполнять функцию ОК/ПОДТВЕРЖДЕНИЕ . Когда заставка закончилась, вокруг «A» появляется пульсирующее жёлтое кольцо.
Вход начинается резко, без плавного перехода, сразу после нажатия «A». Он доигрывает до конца и так же резко сменяется меню. 
Меню доигрывает до конца и замирает на последнем кадре. Только после этого разделы и крестовина становятся нажимаемыми.
Кнопки

«A» работает всегда. 
«B» работает всегда и с любого экрана: возвращает в самое начало заставки и запускает её заново. Выбор раздела при этом сбрасывается.
Крестовина перемещает выбор по разделам меню: вверх и вниз по шести рядам, влево и вправо между двумя колонками.
Разделы меню (12 штук, от Suplar до Əlavələr) можно выбрать и прямым нажатием. Выбранный раздел подсвечивается жёлтой рамкой, первым выбран Suplar.
С клавиатуры: «A» или Enter, «B» или Esc, стрелки.
Музыка

Фоном играет одна мелодия по кругу без пауз и щелчков, на громкости 25%.
Она стартует с началом анимации.
При переходах между экранами, выборе разделов и нажатии «B» она не прерывается, не начинается заново и не накладывается сама на себя.

Выбор раздела только подсвечивает его, содержимое раздела (блюда и цены) не открывается.
В видео меню нарисована жёлтая рамка вокруг Suplar.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://yungulvari.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7bfcc1ea-f1fd-483c-bf08-74bda9b416fd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
