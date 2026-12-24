# Джалка · демо персонажа

Из корня репозитория запустить `python3 -m http.server 3000` и открыть /character/.
Джойстик или WASD, удержание «Бег» или Shift, свайп по сцене, кнопка у двери или E. Для выхода остановиться. Отдельная сцена без подключения к серверам основной игры.

## Модель
MakeHuman Community, CC0 по заголовкам обоих файлов. Для повторной сборки загрузить в эту папку
[base.obj](https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj)
и [male.target](https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/targets/macrodetails/caucasian-male-young.target).
Запустить `python3 build.py` с NumPy. Формат man.bin — число вершин uint32, позиции float32 XYZ, индексы uint16 и цвета RGB8. Скелет и веса создаются при загрузке в actor.js.

Машины из assets/cars. Коллизии упрощённые. У кузовов нет отдельных анимированных дверей. Магазины представлены фасадами.
