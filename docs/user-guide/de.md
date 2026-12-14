# AllWallet Benutzerguide

Entwurf für AllWallet 0.5.14. Alle Beispiele verwenden fiktive Menschen, Produkte und Beträge.

## 01. Über AllWallet
Verwenden Sie AllWallet, um persönliche Einnahmen und Ausgaben zu registrieren, Gruppenkosten zu teilen und Inventoren zu verwalten. Eine Lösung oder Kaufantrag bewegt kein Geld oder stellt eine Bestellung.

## 02. Installation der App
Erhalten Sie die Android APK und ihre SHA-256 Datei aus der offiziellen Release. Wenn Android eine Signatur-Missmatch melden, erstellen und überprüfen Sie eine Backup in der alten App vor dem Verfahren. In einem kompatiblen Browser verwenden Sie die PWA Install-Fast, um die App auf dem Home-Screen hinzuzufügen.

## 03. Anmeldung oder Erstellen eines Kontos
Öffnen Sie Profil und wählen Sie eine verfügbare Anmeldung Option. Wenn Sie eine Verifikations-E-Mail erhalten, überprüfen Sie die Adresse und folgen Sie dem Link. Backup lokale Aufzeichnungen vor dem Übergang zu einem anderen Gerät.

## 04. Dashboard und Navigation
Die Dashboard zeigt die Balance, Einkommen, Kosten und jüngste Eintragungen an. Überprüfen Sie die ausgewählte Periode. Verwenden Sie die Navigationsbar für Inventory, Groups und Reports oder die Zentralknapp für eine neue Eintragung.

## 05. Persönliche Portfolio
Überprüfen Sie, ob das persönliche Portfolio aktiv ist, bevor Sie eine persönliche Einführung hinzufügen. Gruppen- und persönliche Berichte können verschiedene Aufzeichnungen anzeigen.

## 06. Cash und Bankkarten Konten
Geben Sie jedem Konto einen Namen, den Sie später erkennen werden.Wenn Sie einen Beitrag hinzufügen, wählen Sie das Konto, wo das Geld tatsächlich kam oder ging.

## 07. Einnahmen und Ausgaben
Prüfen Sie Art, Betrag, Datum und Konto vor dem Speichern. Bei einem Anfangssaldo von null verbleiben nach 5.000.000 UZS Einnahmen und 1.500.000 UZS Ausgaben 3.500.000 UZS.

## 08. Kategorien und Währungen
Verwaltung von Einkommen und Ausgaben Kategorien in Profil → Kategorien. Änderung der Währungslabel in Einstellungen konvertiert keine bestehenden Beträge. Halten Sie die Währungen beim Überprüfen von Berichten getrennt.

Verwenden Sie den Plus-Taste neben dem Kategorienfeld, um eine Kategorie hinzuzufügen, ohne die Eingabe zu schließen.

## 09. Kalkulator
Geben Sie eine Ausdruck in einem Feld, das Berechnungen unterstützt, und prüfen Sie das Ergebnis. Zum Beispiel, 100.000 × 5 = 500.000. Prüfen Sie, dass der Wert im richtigen Feld ist, bevor Sie speichern.

Tippen Sie ein Betrag, Menge oder Preisfeld, um die numerische Schaltfläche zu öffnen. Verwenden Sie = zu berechnen und geben Sie das Ergebnis ein. Speichern Sie den Eingang separat.

## 10. Eine Gruppe erstellen
Öffnen Sie Gruppen, erstellen Sie eine Gruppe und geben Sie es einen Namen. Überprüfen Sie, ob es eine Cloud-Gruppe ist, wenn andere Personen Zugriff benötigen. Überprüfen Sie den Bildschirmtitel, bevor Sie eine Kosten aufzeichnen.

## 11. Einladung von Gruppenmitgliedern
Öffnen Sie die Mitgliederliste der Cloud-Gruppe und verwenden Sie die verfügbare Einladungsaktion. Senden Sie die Einladung an die gewünschte Person und überprüfen Sie, dass sie in der Liste angezeigt werden.

## 12. Berechtigungen der Mitglieder
Schauen Sie sich die Gruppe-Mitgliedernliste an, um zu sehen, wer die Gruppe besitzt. Fragen Sie den Besitzer über jede Aktion Ihre Rolle nicht zugreifen kann.

## 13. Gruppenausgaben aufteilen
Wählen Sie die zahlenden und beteiligten Personen. Gleich teilt den Betrag unter den ausgewählten Personen auf. Bei Exakt geben Sie den Anteil jeder Person ein. Die Summe muss dem Gesamtbetrag entsprechen.

## 14. Schulden und Zahlungen
Prüfen Sie Zahler, Empfänger und Währung. Erfassen Sie in der Gruppenkasse den tatsächlich gezahlten Betrag. Bei 400.000 UZS von 1.000.000 UZS bleiben 600.000 UZS offen. Speichern Sie offline einen Entwurf und senden Sie ihn nach dem Verbindungsaufbau erneut.

## 15. Persönliches Lager und Gruppenlager
Das persönliche Lager bleibt auf dem Gerät. Das Gruppenlager sehen nur berechtigte Mitglieder. Prüfen Sie vor der Buchung das aktive Profil und Ihre Berechtigungen. Gruppenkasse und persönliche Kasse werden getrennt geführt.

## 16. Ein Produkt erstellen
In Inventory öffnen Sie das Add-Product-Formular und geben Sie den Namen und die Einheit ein. Suchen Sie zuerst die Liste, um ein duplikiertes Produkt zu vermeiden.

## 17. Wareneingang und Warenausgang
Wählen Sie Artikel, Menge, Stückpreis und Datum. 100.000 Etiketten zu je 5 UZS kosten 500.000 UZS. Ein Verkauf von 20.000 Stück lässt 80.000 übrig. Beim Artikelwechsel werden Preisvorschlag, Gesamtbetrag und Vollzahlung neu berechnet. Manuelle Preise und Teilzahlungen bleiben erhalten.

## 18. FIFO-Einstandskosten und Gewinn
FIFO verbraucht zuerst die ältesten verfügbaren Bestände. Die gerundeten Einstandskosten eines Loses werden auf Teilverkäufe verteilt. Der letzte Verkauf übernimmt den verbleibenden Betrag. Bei 20.000 Etiketten zu 8 UZS entstehen 160.000 UZS Umsatzerlöse, 100.000 UZS Kosten und 60.000 UZS Bruttogewinn. Für den geschätzten Nettogewinn sind Betriebsausgaben abzuziehen.

## 19. Rückgaben und Stornierungen
Öffnen Sie die ursprüngliche Lagerbewegung. Eine Warenrückgabe ändert den Bestand. Ein vollständiges Storno kehrt die ursprüngliche Lagerbuchung um und erscheint im Bericht am Stornodatum. Erfassen Sie eine tatsächliche Erstattung separat in der passenden Kasse.

## 20. Barcode Scanner
Frame den gesamten Barcode im Inventory-Scanner. Verbesserung der Beleuchtung, wenn der Code unlesbar ist, oder Suche nach dem bestehenden Produkt. Bewahren Sie führende Zero.

## 21. Berichte und Charts
Wählen Sie die Berichterstattungszeit, Währung und verfügbare Inventor- oder Kategorienfilter aus. Verwenden Sie die gleichen Filter, wenn Sie die Tabelle und die Tabelle vergleichen.

## 22. CSV, XLSX oder PDF exportieren
Filtern Sie den Bericht und wählen Sie ein Format. PDF ist auf 2.500 Zeilen begrenzt. Wählen Sie darüber hinaus XLSX oder CSV oder kürzen Sie den Zeitraum. Vergleichen Sie die Summen vor dem Teilen.

## 23. AI Smart Check
Öffnen Sie eine neue Gruppenausgabe und fotografieren Sie den Beleg oder wählen Sie ihn aus der Galerie. Die lokale Texterkennung erstellt einen Entwurf. Prüfen Sie Gerichte, Mengen und Beträge und wählen Sie die Beteiligten pro Gericht. Zwei Portionen zu 45.000 UZS und Tee für 12.000 UZS ergeben 102.000 UZS. Teilen zwei Personen die Portionen und drei den Tee, betragen die Anteile 49.000, 49.000 und 4.000 UZS. Prüfen Sie Servicegebühr und tatsächliche Zahlungen vor dem Speichern.

## 24. AI Voice
Erlauben Sie den Mikrofonzugriff und sprechen Sie die Buchung ein. Die Erkennung hängt von Gerät und Sprache ab. Prüfen Sie Buchungsart, Datum, Betrag und zahlende Person im Entwurf. Wählen Sie bei mehrdeutigen Namen die richtige Person und bestätigen Sie das Speichern selbst.

## 25. Finanzhilfe A.
Öffnen Sie die Analyse für die relevanten Periode und Währung. Vergleichen Sie die Ausgabe mit dem Bericht. Wenn das Ergebnis unklar ist, überprüfen Sie die Filter und verwenden Sie den Standardbericht.

## 26. AI Geschäft
Überprüfen Sie den Inventor und die Zeit, wenn Sie Verkäufe, Kosten für Waren und Betriebskosten überprüfen. Halten Sie Ihre persönlichen Kosten getrennt. Wenn die Cache unvollständig ist, warten Sie auf Synchronisierung.

## 27. Intelligentes Budget
Legen Sie ein Monatsbudget und Grenzen je Kategorie fest. Bei 1.000.000 UZS entsprechen 50 %, 80 % und 100 % den Beträgen 500.000, 800.000 und 1.000.000 UZS.

## 28. Sparzwecken
Geben Sie ein Zielbetrag und eine Zieldatum, wenn verfügbar. Ersparen Sie UZS 500,000 pro Monat würde UZS 3,000,000 in etwa sechs Monaten von Null erreichen.

## 29. Smart Kauf
Überprüfen Sie den Verkaufszins, die aktuellen Aktien, die Mindestaktien und die geschätzte Nachfrage über 7, 14, und 30 Tage. Bei 20 Einheiten pro Tag, geschätzte Nachfrage 140, 280 und 600 Einheiten. Mit 100 Einheiten auf der Hand und 30 in der Reserve zu halten, die sieben Tage Planungs-Schätzung ist 70 mehr. Entschließen Sie, ob Sie bestellen.

## 30. Wiederholte Zahlungserinnerungen
Wählen Sie einen Zeitplan und Datum. Wenn erforderlich, schneiden Sie die Erinnerung oder bestätigen Sie eine Zahlung, die Sie gemacht haben. Nach einer Unterbrechung, überprüfen Sie die Einträge, bevor Sie erneut bestätigen.

## 31. Notifikationen
Aktivieren Sie die gewünschten Meldungsarten in Settings.Wenn eine Meldung nicht angekommen ist, überprüfen Sie die Android-Erlaubnis und den Schaltflächen für diesen Typ.

## 32. Acht Designs
Das dunkle Emerald Glass ist das kostenlose Standarddesign. Die übrigen sieben Designs erfordern ein verifiziertes kostenpflichtiges Premium- oder Business-Abo. Der kostenlose Test schaltet sie nicht frei. Endet der Zugang, erscheint Emerald Glass. Die bisherige Auswahl bleibt gespeichert.

## 33. Kostenlos, Premium und Business
Überprüfen Sie Ihren aktuellen Plan unter Einstellungen → Pläne und Abonnement. Preis und Einkauf hängt von Verfügbarkeit und genehmigten Release-Daten ab.

Wenn die Gerät Uhr deutlich zurück bewegt oder die cached-Abonnementzeit unbefehlbar ist, rufen Sie erneut zum Internet ein. Bezahlte Zugriff kommt nachdem der Server die Abonnement erneut verifiziert. Offline-Verichtigung dauert bis zu sieben Tage nach der letzten Server-Check.

## 34. PIN und Biometrie
Verwalten Sie die App-Sperre in den Sicherheitseinstellungen. Biometrie hängt von Gerät und System ab. Richten Sie zuerst einen Fingerabdruck oder eine andere unterstützte Methode am Telefon ein.

## 35. Offline Nutzung
Persönliche Aufzeichnungen bleiben lokal offline verfügbar. Cloud-Gruppen können cached-Daten anzeigen. Check for group updates once the connection returns.

## 36. Cross-Datei synchronisierung
Cloud-Gruppen benötigen eine arbeitende Internetverbindung und eine Konto-Session. Um ein persönliches Portfolio auf ein anderes Gerät zu vertreiben, exportieren Sie eine Backup und wiederherstellen Sie es dort.

## 37. Wiederherstellen und Wiederherstellen
Verwenden Sie die Option für den Datenübertragung in Settings, um eine Backup sicher zu exportieren und zu speichern. Vor dem Import, Backup Ihre aktuellen Dateien und lesen Sie die Wiederherstellung Bestätigung.

## 38. Von Birga Hamyon nach AllWallet
Exportieren Sie eine Backup aus der alten App. Wenn die Unterschriften passen, kann Android die bestehende App aktualisieren. Wenn eine Import erforderlich ist, wählen Sie die alte Backup in AllWallet. Vergleichen Sie den Balance und die Einträge zählen.

## 39. Datenschutz und Konto lösung
Lesen Sie die Datenschutzerklärung, um zu sehen, was auf dem Gerät bleibt und wann der Server verwendet wird. Backup alle Dateien, die Sie benötigen und überprüfen Sie die Wirkung auf Gruppenmitgliedschaft, bevor Sie die Konto-Einstellungsanfrage in Settings verwenden.

## 40. Häufig gestellte Fragen
**Warum ist die Balance anders?** Überprüfen Sie die Periode, Profil, Konto und Währung. **Warum ist der Gesamtbeitrag leer?** Erstellen Sie den Hintergrund, scannen Sie erneut und überprüfen Sie den Original. **Was eine Sprache ändert Konvertierungsbetrag?** Sprache ändert die Art und Weise, wie die Werte angezeigt werden.

## 41. Problemlösung
Überprüfen Sie die Android-Erlaubnisse, wenn die Kamera fällt, verwenden Sie eine App, die den exportierten Dateityp unterstützt, und überprüfen Sie Ihre Verbindung und Konto, wenn die Gruppendaten aufhören zu aktualisieren. Wenn das Problem wiederholt, beachten Sie die Version, Bildschirm, Aktion und Fehler. Halten Sie die Konto-Daten und Backups privat.
