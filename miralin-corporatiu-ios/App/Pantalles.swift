import ServeiMotorCore
import SwiftUI

struct PantallaPrincipal: View {
    @Bindable var motor: Motor
    @State private var train = "", stop = CorporateServicePlan.firstStop, via = 1
    @State private var date = Date.now, schedule = ""

    var body: some View {
        NavigationStack {
            Form {
                if !motor.message.isEmpty { Label(motor.message, systemImage: "exclamationmark.triangle").foregroundStyle(.orange) }
                if motor.isTracking { tracking } else { start }
                alerts
                Section {
                    Toggle("Segueix amb la pantalla bloquejada", isOn: $motor.backgroundEnabled)
                } footer: {
                    Text(motor.backgroundEnabled
                        ? "Fa servir la ubicació per mantenir l'app activa. La posició no es desa ni s'envia. Si tanques l'app des del selector, el seguiment s'atura."
                        : "Sense ubicació: mentre l'app sigui oberta, la pantalla no s'apagarà.")
                }
                Section {
                    Button(motor.hasCredentials ? "Canvia les credencials" : "Introdueix les credencials") { motor.showLogin = true }
                    if motor.hasCredentials { Button("Esborra les credencials", role: .destructive) { motor.logout() } }
                    NavigationLink("Registre de la prova") { PantallaRegistre(motor: motor) }
                } footer: { Text("Prototip no validat. No substitueix la informació oficial del servei.") }
            }
            .navigationTitle("El meu servei")
            .sheet(isPresented: $motor.showLogin) { PantallaAcces(motor: motor) }
        }
    }

    @ViewBuilder private var tracking: some View {
        if let e = motor.eye, let s = motor.status {
            Section {
                VStack(alignment: .leading, spacing: 8) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(e.train.isEmpty ? e.label : e.train).font(.largeTitle.bold())
                        if !e.train.isEmpty { Text(e.label).font(.headline).foregroundStyle(.secondary) }
                        Spacer()
                        Text(e.countdown).font(.largeTitle.bold()).monospacedDigit()
                    }
                    HStack {
                        Text(e.station + (e.track == "—" || e.track.isEmpty ? "" : " · Via \(e.track)"))
                        Spacer()
                        Text(e.clock).monospacedDigit()
                    }
                    if e.headway != "--" {
                        Text("Interval \(e.headway)" + (e.laps > 0 ? " · +\(e.laps) volta" : ""))
                            .font(.subheadline).foregroundStyle(e.exceedsMdm ? .orange : .secondary)
                    }
                    Text(s.details).font(.footnote).foregroundStyle(.secondary)
                }.accessibilityElement(children: .combine)
                if motor.blocked { Button("Torna a identificar-te") { motor.showLogin = true } }
                Button("Atura el seguiment", role: .destructive) { motor.stop() }
            } header: {
                Text(motor.demo ? "Demostració · dades sintètiques" : motor.preview ? "Previsualització · fora d'horari" : "Seguiment")
            }
            if !motor.rows.isEmpty {
                Section("Servei") {
                    ForEach(Array(motor.rows.enumerated()), id: \.offset) { i, r in
                        Button { motor.selectRow(i) } label: { Fila(segment: r, current: i == motor.currentRow) }
                    }
                }
            }
        }
    }

    @ViewBuilder private var start: some View {
        Section {
            Button("Demostració amb dades sintètiques") { motor.start(.demo(start: Motor.now)) }
        } footer: { Text("Uns 15 minuts: espera, avís, relleu, conducció i final. No cal cap credencial.") }
        Section("Seguiment manual") {
            TextField("Tren (per exemple, 407)", text: $train).keyboardType(.numberPad)
            Picker("Estació", selection: $stop) {
                ForEach(CorporateServicePlan.firstStop...CorporateServicePlan.lastStop, id: \.self) { Text(CorporateServicePlan.stationName($0)).tag($0) }
            }
            if !CorporateServicePlan.terminal(stop) {
                Picker("Via", selection: $via) { Text("Via 1").tag(1); Text("Via 2").tag(2) }.pickerStyle(.segmented)
            }
            Button("Segueix el tren") {
                motor.start(.manual(train: train, stop: stop, via: CorporateServicePlan.terminal(stop) ? 0 : via, viewer: nil))
            }.disabled(!CorporateServicePlan.validTrain(train))
        }
        Section {
            DatePicker("Data", selection: $date, displayedComponents: .date)
            TextField("Servei", text: $schedule, axis: .vertical).font(.footnote.monospaced()).autocorrectionDisabled().textInputAutocapitalization(.never)
            Button("Segueix el servei") {
                let day = date.formatted(.iso8601.year().month().day().dateSeparator(.dash))
                motor.start(.servei(.init(date: day, schedule: schedule.trimmingCharacters(in: .whitespacesAndNewlines))))
            }.disabled(schedule.isEmpty)
        } header: { Text("Servei") } footer: { Text("El web l'omple sol amb un enllaç miralincorp://. Aquí es pot enganxar per a proves.") }
    }

    private var alerts: some View {
        Section("Avisos") {
            Toggle("Avisa'm", isOn: Binding(get: { motor.alertSettings.enabled }, set: { motor.setAlerts($0, nil) }))
            Stepper("\(motor.alertSettings.margin) min abans",
                    value: Binding(get: { motor.alertSettings.margin }, set: { motor.setAlerts(nil, $0) }), in: 1...120)
        }
    }
}

private struct Fila: View {
    let segment: CorporateServicePlan.Segment
    let current: Bool
    private func hour(_ m: Int) -> String { String(format: "%02d:%02d", m / 60 % 24, m % 60) }
    var body: some View {
        HStack {
            Text("\(hour(segment.start))–\(hour(segment.end))").monospacedDigit()
            Text(segment.type).bold().frame(width: 44)
            Text(segment.from == segment.to ? CorporateServicePlan.stationName(segment.from)
                : CorporateServicePlan.stationName(segment.from) + " → " + CorporateServicePlan.stationName(segment.to)).lineLimit(2)
            Spacer()
            Text(segment.train).bold()
        }
        .font(.footnote).foregroundStyle(.primary)
        .listRowBackground(current ? Color.yellow.opacity(0.3) : nil)
        .accessibilityAddTraits(current ? .isSelected : [])
    }
}

private struct PantallaAcces: View {
    let motor: Motor
    @State private var user = "", password = ""
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Usuari", text: $user).textContentType(.username).autocorrectionDisabled().textInputAutocapitalization(.never)
                    SecureField("Contrasenya", text: $password).textContentType(.password)
                } footer: {
                    Text("Es desen només al clauer d'aquest iPhone i només s'envien per HTTPS a aplicacions.tmb.cat. Si TMB les rebutja, no es tornen a provar soles.")
                }
                Button("Desa") { motor.login(user: user, password: password) }
                    .disabled(user.isEmpty || user.contains(":") || password.isEmpty)
            }
            .navigationTitle("Accés corporatiu")
            .toolbar { Button("Cancel·la") { dismiss() } }
        }
    }
}

private struct PantallaRegistre: View {
    let motor: Motor
    var body: some View {
        List {
            Section("Resum") { Text(motor.log.summary).font(.footnote.monospaced()) }
            Section("Incidències") {
                ForEach(Array(motor.log.entries.suffix(100).reversed().enumerated()), id: \.offset) { _, e in
                    Text("\(OfficialDepartureCountdown.clock(e.at)) \(e.text)").font(.caption.monospaced())
                }
            }
        }
        .navigationTitle("Registre")
        .toolbar { ShareLink(item: motor.log.export) }
    }
}
