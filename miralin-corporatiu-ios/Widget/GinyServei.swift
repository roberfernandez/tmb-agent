import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

@main struct GinysServei: WidgetBundle {
    var body: some Widget { GinyServei() }
}

struct GinyServei: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: ActivitatServei.self) { c in
            PantallaBloqueig(state: c.state, stale: c.isStale, demo: c.attributes.demo)
                .activityBackgroundTint(.black.opacity(0.85))
                .activitySystemActionForegroundColor(.yellow)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading) {
                        Text(c.state.train.isEmpty ? c.state.label : c.state.train).font(.title2.bold())
                        Text(c.state.label).font(.caption).foregroundStyle(.secondary)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Compte(state: c.state, stale: c.isStale).font(.title2.bold()).foregroundStyle(.yellow)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Posicio(state: c.state, stale: c.isStale)
                        Spacer()
                        Text(c.state.clock).monospacedDigit()
                    }.font(.footnote)
                }
            } compactLeading: {
                Text(c.state.train.isEmpty ? c.state.label : c.state.train).bold().foregroundStyle(.yellow)
            } compactTrailing: {
                Compte(state: c.state, stale: c.isStale).frame(maxWidth: 52)
            } minimal: {
                Text(c.state.train.isEmpty ? "L4" : c.state.train).font(.caption2.bold())
            }
        }
        .supplementalActivityFamilies([.small])   // Smart Stack de l'Apple Watch
    }
}

/// El compte enrere el pinta el sistema: avança encara que l'app no s'executi.
private struct Compte: View {
    let state: ActivitatServei.ContentState
    let stale: Bool
    var body: some View {
        // Una previsió antiga no es mostra com a actual (com a Android). Una hora de l'horari sí.
        if let target = state.target, target > .now, state.exact || !stale {
            HStack(spacing: 0) {
                if !state.exact { Text("~") }
                Text(timerInterval: Date.now...target, countsDown: true).monospacedDigit().multilineTextAlignment(.trailing)
            }
        } else { Text("--") }
    }
}

private struct Posicio: View {
    let state: ActivitatServei.ContentState
    let stale: Bool
    var body: some View {
        if stale && !state.exact {
            Label("Sense dades recents · obre l'app", systemImage: "exclamationmark.triangle").foregroundStyle(.orange)
        } else {
            Text(state.station + (state.track.isEmpty || state.track == "—" ? "" : " · V\(state.track)")).lineLimit(1)
        }
    }
}

private struct PantallaBloqueig: View {
    @Environment(\.activityFamily) private var family
    let state: ActivitatServei.ContentState
    let stale, demo: Bool
    var body: some View {
        if family == .small {
            VStack(alignment: .leading) {
                HStack {
                    Text(state.train.isEmpty ? state.label : state.train).bold()
                    Spacer()
                    Compte(state: state, stale: stale).foregroundStyle(.yellow)
                }.font(.title3)
                Posicio(state: state, stale: stale).font(.caption)
            }.padding(8)
        } else {
            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .firstTextBaseline) {
                    Text(state.train.isEmpty ? state.label : state.train).font(.title.bold())
                    if !state.train.isEmpty { Text(state.label).font(.headline).foregroundStyle(.secondary) }
                    if demo { Text("DEMO").font(.caption2.bold()).padding(3).background(.orange, in: .rect(cornerRadius: 4)) }
                    Spacer()
                    Compte(state: state, stale: stale).font(.title.bold()).foregroundStyle(.yellow)
                }
                HStack {
                    Posicio(state: state, stale: stale)
                    Spacer()
                    Text(state.clock).monospacedDigit()
                }.font(.subheadline)
                HStack {
                    if state.headway != "--" && !state.headway.isEmpty {
                        Text("Interval \(state.headway)").foregroundStyle(state.exceedsMdm ? .orange : .secondary)
                    }
                    if state.laps > 0 { Text("+\(state.laps) volta").foregroundStyle(.secondary) }
                    Spacer()
                    Button(intent: RenovaActivitat()) { Image(systemName: "arrow.clockwise") }
                        .accessibilityLabel("Renova")
                    Button(intent: AturaSeguiment()) { Image(systemName: "stop.fill") }
                        .accessibilityLabel("Atura el seguiment")
                }.font(.caption)
            }.padding().foregroundStyle(.white)
        }
    }
}
