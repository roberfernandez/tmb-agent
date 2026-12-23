#!/usr/bin/env bash
# Compila les classes Android sense modificar-les i les compara amb el port Swift.
set -euo pipefail
cd "$(dirname "$0")"
SRC=../../miralin-corporatiu-android/app/src/main/java/cat/tmbagent/miralincorporatiu
JSOUP=jsoup-1.18.3.jar   # la mateixa versió que build.gradle
[ -f $JSOUP ] || curl -sfLO https://repo1.maven.org/maven2/org/jsoup/jsoup/1.18.3/$JSOUP
mkdir -p out
javac -encoding UTF-8 -d out -cp $JSOUP Paritat.java $SRC/{CorporateBoardParser,CorporateDutyTracker,CorporateServicePlan,CorporateProjection,CorporateTrainSelection,ConnectionOptions,OfficialDepartureCountdown,ServiceAlertPolicy}.java
swift build -c release --package-path .. --product paritat >/dev/null
BIN=$(swift build -c release --package-path .. --show-bin-path)/paritat
total=0
for seed in ${SEEDS:-1 2 3 4 5}; do
  python3 genera.py out/guio-$seed.tsv "$seed" "${N:-400}"
  java -cp out:$JSOUP cat.tmbagent.miralincorporatiu.Paritat out/guio-$seed.tsv out/java-$seed.tsv
  "$BIN" out/guio-$seed.tsv out/swift-$seed.tsv
  cmp out/java-$seed.tsv out/swift-$seed.tsv
  n=$(wc -l < out/java-$seed.tsv); total=$((total+n)); echo "llavor $seed: $n operacions idèntiques"
done
echo "PARITAT CORRECTA: $total operacions"
cut -f1 out/java-*.tsv | sort | uniq -c
