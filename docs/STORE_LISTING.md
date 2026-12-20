# Connect IQ store listing: Tennis

Text to copy and paste into the
[Connect IQ developer dashboard](https://apps.garmin.com/developer/dashboard),
in English (the primary language of the store) and Portuguese. The app
itself speaks six languages.

This listing is ready for version 1.0.0. The dashboard steps are in
[RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md); what still depends on a real
watch is in [To confirm before release](#to-confirm-before-release).

| Field | Value |
|---|---|
| App name | Tennis: Score and Match Stats |
| Type and category | Watch App, Health & Fitness |
| Version | 1.0.0 (`manifest.xml`), package `Tennis.iq` |
| Support | https://github.com/renanleonellocastro/Tennis/issues |
| Images | [Store images](#store-images) and [Screenshots](#screenshots) |

## Rules for every text

* Short description: 140 characters at most, as in the Stretches listing.
* Descriptions are plain text. The store rejects emojis and does not render
  markdown, so the blocks below have neither. Paste them as they are.
* Button names (UP, DOWN, START, BACK) and the on screen names (MENU, FAULT
  and the menu entries) are written as the watch shows them in each language.
* No dashes in the copy, and "Garmin" never alone: "your watch",
  "Garmin devices" or "Garmin Connect".

## Category and type

Health & Fitness. Type: Watch App. This is the category of Stretches; pick
the closest one the dashboard offers.

## Supported devices

The 80 watch models of `manifest.xml`, the same list as Stretches:
Forerunner 55 (the reference device), 70, 165, 170, 245, 255, 265, 570, 745,
945, 955, 965 and 970; fenix 6, 7, 7 Pro, 8, E and 9; Epix 2 and Epix Pro;
Enduro 3; Venu, Venu 2, 3, 4, X1 and Venu Sq; vivoactive 4, 5 and 6;
Instinct 3 AMOLED and Instinct Crossover AMOLED; MARQ 2; Descent Mk3 and
D2 Mach. All of them run Connect IQ API 3.2 or newer.

Notes for the listing:

* Singles only in version 1.
* The GPS switch shows only on watches that have GPS.
* Watches without UP and DOWN buttons score by touch and show MENU and
  FAULT buttons on the screen.

## Permissions

The three permissions of `manifest.xml` and why each one is needed.

* **Fit**: records the match or the practice as an activity (Tennis sport),
  with the heart rate, calories and time that the watch measures.
* **FitContributor**: adds the data of the app to that activity: steps and
  distance for the activity and for each set, set scores, final score,
  statistics, match setup with tags and the point log. A practice gets the
  hits and misses of each block instead. Only steps, distance, hits and
  misses carry a label, so those are the ones Garmin Connect can show; the
  others are read by the export converter.
* **Positioning**: turns the GPS on only when the player switches GPS on in
  the match setup. The watch adds the track to the activity. The app itself
  does not read or keep the positions.

The app asks for no other permission. It has no Communications permission,
so it cannot reach the internet or the phone.

## Privacy

Privacy policy: not required, the app collects no personal data. Statement
for the dashboard, in English (each full description below carries the same
statement in its own language):

> Tennis has no accounts, no ads and no data collection. It has no internet
> access. The match in progress is kept on the watch, and saved matches are
> recorded as activities in your own Garmin account. The web report
> (https://renanleonellocastro.github.io/Tennis/) reads the activity file in
> your browser and uploads nothing; a share link carries the report inside
> the link itself. The export converter runs on your own computer and sends
> nothing anywhere.

## English

### App name

Tennis: Score and Match Stats

### Short description

> Tennis score on your watch: log how every point ended and where balls went out, then see full match stats and a web report.

### Tags

`tennis` · `score` · `scoreboard` · `match` · `statistics` · `serve` · `ace` · `double fault` · `tie break` · `practice` · `heat map` · `racket sports`

### Full description

```
Your tennis match, point by point, on your wrist.

Tennis keeps the score while you play and remembers how every point ended. One press gives the point to you or to your opponent, one more says how it ended. The watch tracks who serves, from which side and when to change ends, and records the match as a Tennis activity with heart rate, calories, steps, distance and optional GPS. After the match you get a statistics report on the watch, and a free web report with every detail of your game.

WHAT YOU CAN DO
* Play five formats: best of 3 sets, 2 sets plus a 10 point match tie break, 1 set, pro set to 8 games, or a tie break only. No advantage scoring is a switch.
* Choose how much to log. Simple: one press, who won the point. Detailed: the next press says how it ended. Out and net have their own keys, winner one key, and the ace is one step away when the winner served.
* Say where a ball out went: long, wide left, wide right or on the own side of the player who hit it, with one more press.
* Log serve faults with one button. The first press marks a second serve. The second press is a double fault and the point goes to the receiver.
* Read the score at a glance: game points in large digits, set score on top, a ball next to the server, a mini court with the side to serve from, heart rate and match clock.
* See the break point, set point and match point labels, and feel a vibration when it is time to change ends. Each kind of entry has its own short buzz, so you can log without looking.
* Undo the last entry with one press, or fix the score from the menu.
* Pause, end, save or discard. A match interrupted when the app closes can be resumed.
* Study your game on the watch: aces, double faults, first serve percentage, points won on first and second serve, break points won and saved, winners, errors, longest run of points, times and heart rate, for both players.
* Find it in Garmin Connect as a Tennis activity, with one lap per set, plus your steps and distance.
* Tag the match when you save it: clay, hard or grass, match or friendly.
* Practice mode: count hits and misses in blocks, with the success rate of each block.
* Six languages, following the language of your watch: English, Portuguese, Spanish, French, German and Italian.

FREE WEB REPORT
Export the original file of the activity from Garmin Connect and drop it on renanleonellocastro.github.io/Tennis. You get a report made for phones: points won on serve and return, second serve and return, break points, big points, how the points ended drawn on a court with where each ball went out, every game, runs and turnarounds, errors by set, the pace of the match, heart rate on the points and a heat map of where you stood. Type the names of the players and share the whole report with one link. The file is read in your browser and never uploaded.

CONTROLS
* UP: point for me. DOWN: point for the opponent.
* START: serve fault. BACK: undo.
* Hold UP: menu with Pause, Fix the score and End match.
* Touch screens: tap the left half for your point and the right half for the opponent. Watches without UP and DOWN buttons show MENU and FAULT buttons on the screen.

YOUR DATA IS YOURS
Every point is stored inside the activity file, in the open FIT format. Besides the web report, a free converter published with the source code turns that file into CSV and JSON on your own computer. Watch GPS is off by 3 to 5 meters, so the heat map shows tendencies, not exact positions.

SUPPORTED WATCHES
80 models: Forerunner, fenix, Epix, Enduro, Venu, vivoactive, Instinct AMOLED, MARQ, Descent and D2 Mach. GPS is offered on watches that have it. This version is for singles.

PERMISSIONS
* Fit: records the match as an activity.
* FitContributor: adds the tennis data to that activity (steps, distance, set scores, statistics and the point log).
* Positioning: used only when you turn the GPS switch on.

PRIVACY
No accounts, no ads and no data collection. The app has no internet access. Your matches stay on your watch and in your own Garmin account. The web report and the converter run on your own device.

Free and open source under the MIT license.
Questions and ideas: github.com/renanleonellocastro/Tennis/issues
```

### What is new in 1.0.0

```
First release: live score in five match formats, point endings in one press, where every ball out went, serve faults with one button, statistics on the watch, a Tennis activity in Garmin Connect with one lap per set, practice mode, a free web report with a share link, six languages and 80 watches.
```

## Portuguese (Português)

### App name

Tennis: placar e estatísticas da partida

### Short description

> Placar de tênis no relógio: registre como cada ponto terminou e onde a bola saiu, e veja estatísticas completas e um relatório na web.

### Tags

`tênis` · `placar` · `partida` · `estatísticas` · `saque` · `ace` · `dupla falta` · `tie break` · `treino` · `mapa de calor` · `esportes de raquete`

### Full description

```
Sua partida de tênis, ponto a ponto, no pulso.

O Tennis marca o placar enquanto você joga e guarda como cada ponto terminou. Um aperto dá o ponto para você ou para o adversário, e mais um diz como ele terminou. O relógio acompanha quem saca, de que lado e quando trocar de lado, e grava a partida como uma atividade de Tênis com frequência cardíaca, calorias, passos, distância e GPS opcional. No fim você vê as estatísticas no relógio e ganha um relatório gratuito na web com cada detalhe do seu jogo.

O QUE VOCÊ PODE FAZER
* Jogar em cinco formatos: melhor de 3 sets, 2 sets mais um super tie break de 10 pontos, 1 set, pro set até 8 games ou só um tie break. O jogo sem vantagem é uma opção que você liga ou desliga.
* Escolher o nível de detalhe. Simples: um aperto, quem ganhou o ponto. Detalhado: o aperto seguinte diz como o ponto terminou. Fora e rede têm seus próprios botões, winner um botão, e o ace fica a um passo quando quem ganhou o ponto sacou.
* Dizer para onde foi a bola fora: no fundo, aberta à esquerda, aberta à direita ou no próprio lado de quem bateu, com mais um aperto.
* Marcar as faltas de saque com um só botão. O primeiro aperto indica o segundo saque. O segundo é dupla falta e o ponto vai para quem recebe.
* Ler o placar de relance: pontos do game em números grandes, placar dos sets no alto, uma bolinha ao lado de quem saca, uma mini quadra com o lado do saque, frequência cardíaca e tempo de jogo.
* Ver os avisos de break point, set point e match point e sentir uma vibração na hora de trocar de lado. Cada tipo de lançamento tem sua vibração curta, então dá para marcar sem olhar.
* Desfazer o último lançamento com um aperto ou corrigir o placar pelo menu.
* Pausar, encerrar, salvar ou descartar. Uma partida interrompida quando o app fecha pode ser retomada.
* Estudar o seu jogo no relógio: aces, duplas faltas, percentual de primeiro saque, pontos ganhos com o primeiro e com o segundo saque, break points ganhos e salvos, winners, erros, maior sequência de pontos, tempos e frequência cardíaca, para os dois jogadores.
* Encontrar tudo no Garmin Connect como uma atividade de Tênis, com uma volta por set, além dos passos e da distância.
* Classificar a partida ao salvar: saibro, dura ou grama, partida ou amistoso.
* Modo treino: conte acertos e erros em blocos, com o aproveitamento de cada bloco.
* Seis idiomas, de acordo com o idioma do relógio: inglês, português, espanhol, francês, alemão e italiano.

RELATÓRIO GRATUITO NA WEB
Exporte o arquivo original da atividade no Garmin Connect e solte em renanleonellocastro.github.io/Tennis. Você recebe um relatório feito para o celular: pontos ganhos no saque e na devolução, segundo saque e devolução, break points, pontos importantes, como os pontos terminaram desenhados numa quadra com o lugar de cada bola fora, cada game, sequências e viradas, erros por set, o ritmo da partida, a frequência cardíaca nos pontos e um mapa de calor de onde você ficou. Digite o nome dos jogadores e compartilhe o relatório inteiro com um link. O arquivo é lido no seu navegador e nunca é enviado.

CONTROLES
* UP: ponto para mim. DOWN: ponto para o adversário.
* START: falta de saque. BACK: desfazer.
* Segurar UP: menu com Pausar, Corrigir placar e Encerrar.
* Telas de toque: toque na metade esquerda para o seu ponto e na metade direita para o ponto do adversário. Relógios sem os botões UP e DOWN mostram os botões MENU e FALTA na tela.

SEUS DADOS SÃO SEUS
Cada ponto fica gravado dentro do arquivo da atividade, no formato aberto FIT. Além do relatório na web, um conversor gratuito publicado junto com o código transforma esse arquivo em CSV e JSON no seu próprio computador. O GPS do relógio erra de 3 a 5 metros, então o mapa de calor mostra tendências, não posições exatas.

RELÓGIOS COMPATÍVEIS
80 modelos: Forerunner, fenix, Epix, Enduro, Venu, vivoactive, Instinct AMOLED, MARQ, Descent e D2 Mach. O GPS aparece nos relógios que têm GPS. Esta versão é para partidas de simples.

PERMISSÕES
* Fit: grava a partida como uma atividade.
* FitContributor: acrescenta os dados do tênis a essa atividade (passos, distância, placar dos sets, estatísticas e o registro dos pontos).
* Positioning: usada somente quando você liga o GPS.

PRIVACIDADE
Sem contas, sem anúncios e sem coleta de dados. O app não tem acesso à internet. Suas partidas ficam no seu relógio e na sua própria conta Garmin. O relatório na web e o conversor rodam no seu próprio aparelho.

Gratuito e de código aberto, sob a licença MIT.
Dúvidas e ideias: github.com/renanleonellocastro/Tennis/issues
```

### What is new in 1.0.0

```
Primeira versão: placar ao vivo em cinco formatos de partida, como o ponto terminou com um aperto, para onde foi cada bola fora, faltas de saque com um só botão, estatísticas no relógio, atividade de Tênis no Garmin Connect com uma volta por set, modo treino, relatório gratuito na web com link para compartilhar, seis idiomas e 80 relógios.
```

## Store images

Made by `scripts/generate_store_assets.py` from the screenshots below, in the
sizes Stretches used, all under `docs/images/`. Regenerate them after new
screenshots with
`uv run --frozen --with pillow python scripts/generate_store_assets.py`.

| Dashboard field | Size | File |
|---|---|---|
| Hero image | 1440 x 720 (the size the store asks for) | `store-hero.png` |
| Cover | 500 x 500 | `store-cover.png` |
| Store icon, full color | 128 x 128, transparent | `store-icon-24bit.png` |
| Store icon, 64 colors | 128 x 128, MIP palette | `store-icon-64color.png` |
| App icon on the watch | built per device from `resources/drawables/launcher_icon.png` | none to upload |

Garmin rejected a Stretches submission for using "Garmin" alone as a noun
in the images, so the images say "Garmin devices" and the descriptions say
"your watch". "Garmin Connect" is a product name and may stay.

## Screenshots

Taken on the simulators in English from the real screens, with a made up
match (no real player data), 378 by 378 pixels, under
`docs/images/screenshots/`. The simulator gives no heart rate, so the match
screens show the clock alone. Upload them in this order, so the preview
tells the whole story:

1. `match.png`: Forerunner 55 in the middle of a game, set score on top,
   large game points, serve ball, mini court, clock and key names.
2. `break-point.png`: the BREAK POINT label, with a second serve on the
   serve ball.
3. `ending.png`: detailed mode, how the point ended, one ending per key.
4. `out-side.png`: where the ball out went: long, left, right, or hold UP
   for own side.
5. `final.png`: final score with You won, the sets and the time played.
6. `report.png`: the SERVE page of the statistics.
7. `report-points.png`: the POINTS page (aces, winners, net and out errors).
8. `touch.png`: Venu 2, a touch watch with the MENU and FAULT buttons.
9. `square.png`: Venu Sq 2, a rectangular screen.
10. `practice.png`: practice mode with a block in progress.

Also there, not for the store: `home.png`, `setup.png` and
`touch-out-side.png`. The web report screenshots of the README are under
`docs/images/report/` (a phone view of a made up match between Ana and
Bia).

## Support and metadata

* Support contact: the issues page of the GitHub repository,
  https://github.com/renanleonellocastro/Tennis/issues. No personal email
  is shown in the store.
* Source code: https://github.com/renanleonellocastro/Tennis.
* Web report: https://renanleonellocastro.github.io/Tennis/.
* License: MIT.

## To confirm before release

Everything else in this listing was checked against the code, the tests or
a simulator run. These items need a real watch or the owner; the steps are
in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md). Correct the texts above
where the watch ends up different.

1. **Real watch.** The buttons (hold UP for the menu), taps, the MENU and
   FAULT buttons on watches without UP and DOWN, the vibration at the
   change of ends, heart rate, steps, distance and GPS.
2. **Point log from a real watch.** The web report and the "Your data is
   yours" section depend on it. Simulator files were converted point by
   point without a mismatch; a file of a real watch, also with Smart
   Recording, is still to be dropped on the web report.
3. **Garmin Connect.** How the Tennis activity, the laps, Steps, Distance,
   Hits and Misses look in Garmin Connect, and the exact name of "Export
   original".
4. **Dashboard limits.** Only the 140 character limit of the short
   description is known from Stretches. Check the limits of the app name,
   the full description and the tags on the dashboard, and the category
   list.
5. **App name.** The watch shows "Tennis" ("Tênis" in Portuguese, "Tenis"
   in Spanish). The longer store name is a proposal.
6. **Other languages.** The store copy is kept in English and Portuguese.
   The app itself also speaks Spanish, French, German and Italian; the
   dashboard can show the English copy for those, or the older translations
   from the git history of this file can be updated and added back.
