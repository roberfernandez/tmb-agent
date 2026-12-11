# VAGA només en català

## Petició i abast — 2026-12-11

VAGA es presenta exclusivament en català. La portada, les fitxes, la cronologia, Lluites, els peus de foto, la navegació, els textos accessibles i les descripcions dels enllaços utilitzen el català. Es retira el selector ES/CA i la funció de canvi d’idioma queda fixada en català.

`public/proves/vaga/index.html` aplica `src/vaga-language.js` a l’HTML rebut abans de passar-lo al visor aïllat. Les traduccions catalanes ja existents es reutilitzen per als continguts històrics; les descripcions de les referències es tradueixen explícitament. Els noms propis de publicacions i les fonts originals es conserven.

No es modifica la funció privada `tmb-agent-vaga` (versió 12 en la revisió), el fitxer privat, els permisos d’administració ni l’aïllament del visor. Cap relat privat, exportació sindical ni credencial s’incorpora al repositori públic. Els URL i els documents originals no es reescriuen.

## Comprovacions i estat

La transformació s’ha comprovat sobre la còpia HTML de treball amb totes les ampliacions de la funció privada actual: català inicial, textos estàtics, selector eliminat, absència d’accessos al control retirat, idempotència, URL idèntics i sintaxi correcta dels dos scripts.

Les proves automàtiques cobreixen la primera presentació, l’execució i el canvi d’idioma fixat, les referències i la resposta segura si canvia el format del document. El CI del repositori les executa amb la resta de proves.

Estat: candidata pendent de confirmació visual de Róber. La connexió al navegador i l’entorn local no han estat disponibles durant aquesta modificació; les comprovacions de codi i el CI substitueixen la prova visual, que queda pendent.

## Continuïtat i recuperació

Base consultada: `c1f96138d78eaa6a30c45c61cc485a707fc7e7c7`. El canvi només afecta la presentació de VAGA; no s’han modificat altres miniapps ni el motor.

Per recuperar la presentació anterior es pot revertir aquest canvi a GitHub. El contingut privat original continua disponible sense cap migració. No s’ha de donar la candidata per validada fins que Róber confirmi el funcionament.
