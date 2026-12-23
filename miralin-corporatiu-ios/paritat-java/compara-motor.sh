#!/usr/bin/env bash
# Executa el servei Android ORIGINAL (CorporateEyeService.java) amb un Android
# simulat i rellotge virtual, i en compara cada segon amb el motor Swift.
# Només es transformen dues crides: el rellotge i el fil de xarxa.
set -euo pipefail
cd "$(dirname "$0")"
SRC=../../miralin-corporatiu-android/app/src/main/java/cat/tmbagent/miralincorporatiu
JSOUP=jsoup-1.18.3.jar
[ -f $JSOUP ] || curl -sfLO https://repo1.maven.org/maven2/org/jsoup/jsoup/1.18.3/$JSOUP
O=out/motor; rm -rf $O/src $O/cls; mkdir -p $O/src $O/cls
python3 - "$SRC" "$O/src" <<'PY'
import pathlib, sys
src, out = map(pathlib.Path, sys.argv[1:])
for part in open("motor/stubs.txt", encoding="utf8").read().split("//// ")[1:]:
    name, body = part.split("\n", 1)
    p = out / name; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(body, encoding="utf8")
s = (src / "CorporateEyeService.java").read_text(encoding="utf8")
clock, thread = "System.currentTimeMillis()", "Executors.newSingleThreadExecutor()"
assert clock in s and s.count(thread) == 1
s = s.replace(clock, "android.os.Handler.now").replace(thread, "new java.util.concurrent.AbstractExecutorService() {"
  " public void execute(Runnable r) { r.run(); } public void shutdown() {} public java.util.List<Runnable> shutdownNow() { return null; }"
  " public boolean isShutdown() { return false; } public boolean isTerminated() { return false; }"
  " public boolean awaitTermination(long t, java.util.concurrent.TimeUnit u) { return true; } }")
(out / "cat/tmbagent/miralincorporatiu/CorporateEyeService.java").write_text(s, encoding="utf8")
PY
javac -nowarn -encoding UTF-8 -d $O/cls -cp $JSOUP motor/ParitatMotor.java $(find $O/src -name '*.java') \
  $SRC/{CorporateBoardParser,CorporateDutyTracker,CorporateServicePlan,CorporateProjection,CorporateTrainSelection,ConnectionOptions,OfficialDepartureCountdown,ServiceAlertPolicy}.java
swift build -c release --package-path .. --product paritat-motor >/dev/null
BIN=$(swift build -c release --package-path .. --show-bin-path)/paritat-motor
total=0
for seed in ${SEEDS:-1 2 3}; do
  echo "llavor $seed:"; "$BIN" $O "${N:-25}" "$seed"
  java -Xmx3g -cp $O/cls:$JSOUP cat.tmbagent.miralincorporatiu.ParitatMotor $O/guio-$seed.tsv $O/java-$seed.tsv
  cmp $O/java-$seed.tsv $O/swift-$seed.tsv
  n=$(wc -l < $O/java-$seed.tsv); total=$((total+n)); echo "  $n segons idèntics"
done
echo "PARITAT DEL MOTOR CORRECTA: $total segons simulats"
