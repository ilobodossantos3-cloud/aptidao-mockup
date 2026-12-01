#!/bin/bash
# Tira screenshots do mockup com o Chrome headless (correr FORA do sandbox).
# Uso: ./tirar-screenshots.sh
cd "$(dirname "$0")"
mkdir -p screenshots
shot() { # $1 = ficheiro, $2 = hash, $3 = altura
  google-chrome-stable --headless=new --disable-gpu --hide-scrollbars \
    --virtual-time-budget=3000 --window-size=1100,"$3" \
    --screenshot="$PWD/screenshots/$1" "file://$PWD/index.html$2" 2>/dev/null
}
shot 01-formulario-vazio.png ""           2300
shot 02-exemplo1-apto.png    "#exemplo=1" 4200
shot 03-exemplo2-pendente.png "#exemplo=2" 4200
shot 04-exemplo3-encaminhamento.png "#exemplo=3" 4800
ls -la screenshots
