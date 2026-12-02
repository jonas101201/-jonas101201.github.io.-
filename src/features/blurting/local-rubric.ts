type Check = readonly [label: string, ...formulations: string[]];
type TaskRubric = Record<string, readonly Check[]>;

// These are recognition cues derived from the corresponding study-sheet points.
// The source explanation remains the rubric for judging the answer.
export const localRubrics: Record<string, TaskRubric> = {
  'bk1-lf1-kompetenzen': {
    bereiche: [
      ['Fachkompetenz', 'Fachkompetenz'], ['Methodenkompetenz', 'Methodenkompetenz'],
      ['Sozialkompetenz', 'Sozialkompetenz'], ['Kommunikative Kompetenz', 'kommunikative Kompetenz', 'Kommunikationskompetenz'],
      ['Selbstkompetenz', 'Selbstkompetenz'], ['Lernkompetenz', 'Lernkompetenz'],
      ['Zusammenspiel im beruflichen Handeln', 'wirken zusammen', 'greifen ineinander', 'miteinander verbunden', 'ergänzen sich'],
    ],
    transfer: [
      ['Wissen in einer Handlungssituation einsetzen', 'Transfer', 'Wissen anwenden', 'in der Praxis anwenden', 'relevante Informationen auswählen'],
      ['Handeln begründen und Verantwortung übernehmen', 'begründet handeln', 'Handeln begründen', 'Verantwortung übernehmen'],
      ['Wissen, Können und Haltung verbinden', 'Wissen Können und Haltung', 'Haltung'],
    ],
    praxis: [
      ['Konflikt und Bedürfnisse einordnen', 'Entwicklungsstand', 'Bedürfnisse einordnen', 'Bedürfnisse erkennen'],
      ['Vorgehen und Kommunikation', 'Vorgehen strukturieren', 'Grenzen verständlich', 'Beziehung halten'],
      ['Selbstregulation und Reflexion', 'Ärger regulieren', 'eigene Gefühle regulieren', 'Handlungsalternative', 'Vorgehen reflektieren'],
    ],
  },
  'bk1-lf2-faktoren': {
    wechselwirkung: [
      ['Einseitige Erklärungen', 'Erbtheorien', 'Milieutheorien', 'jeweils eine Seite', 'nur die Anlage', 'nur die Umwelt'],
      ['Zusammenwirken von Anlage und Umwelt', 'Wechselwirkung', 'Anlage und Umwelt', 'Erbanlagen und Umwelt', 'beeinflussen einander'],
    ],
    umwelt: [
      ['Umwelteinflüsse', 'Umwelt', 'Umwelteinflüsse', 'Umweltbedingungen'],
      ['Aktivität der Gene', 'Genaktivität', 'Aktivität von Genen', 'Aktivität der Gene', 'Genexpression'],
      ['Grenzen der Vorhersage und Steuerung', 'keine sichere Vorhersage', 'nicht sicher vorhersagen', 'keine beliebige Steuerbarkeit', 'nicht beliebig steuern'],
    ],
  },
  'bk1-lf2-entwicklungsbereiche': {
    zusammenspiel: [
      ['Beispiel für gemeinsames Handeln', 'gemeinsamen Bauen', 'zusammen bauen', 'miteinander bauen'],
      ['Mehrere beteiligte Bereiche', 'Denken', 'Feinmotorik', 'Sprache', 'emotionale Sicherheit', 'soziale Regeln'],
      ['Bereiche wirken im Kontext zusammen', 'greifen ineinander', 'Wechselwirkung', 'wirken zusammen', 'nicht isoliert'],
    ],
    unterscheidung: [
      ['Körperliche Ausführung und Wahrnehmung', 'Körperkraft', 'Feinmotorik', 'Härte und Form', 'Wahrnehmung'],
      ['Planung, Sprache und Regeln', 'Planen der Handlung', 'sprachliche Absprachen', 'Regeln zur Sicherheit', 'Handlung planen'],
      ['Keine vorschnelle Zuordnung einer Schwierigkeit', 'nicht eindeutig', 'mehrere Entwicklungsbereiche', 'nicht auf einen einzigen'],
    ],
    beobachtung: [
      ['Konkret beobachtbares Verhalten', 'hält die Schüssel', 'rührt mit der anderen', 'bittet ein anderes Kind um Hilfe', 'bittet um Hilfe'],
      ['Bezug zu einem Entwicklungsbereich', 'Koordination', 'kommunikatives Handeln', 'soziales Handeln', 'kommunikatives und soziales Handeln'],
    ],
  },
  'bk1-lf3-bindung': {
    beziehung: [
      ['Funktion von Beziehungen', 'Kontakt', 'Kommunikation', 'Zusammenarbeit'],
      ['Bindung entsteht über Zeit und bleibt vergleichsweise stabil', 'über längere Zeit', 'vergleichsweise stabil', 'dauerhafte Bindung', 'langfristig'],
    ],
    naehe: [
      ['Nähe und Sicherheit bei Belastung', 'Nähe und Sicherheit', 'Angst', 'Unsicherheit', 'Schutz suchen'],
      ['Vertrauen durch verlässliche Erfahrungen', 'wiederholte positive Erfahrungen', 'Vertrauen', 'Verlässlichkeit', 'verlässlich erlebt'],
    ],
    bezug: [
      ['Bindung zu mehreren Personen möglich', 'mehreren Menschen', 'mehrere Bezugspersonen', 'mehreren Bezugspersonen', 'mehr als eine Bindung'],
      ['Fachkraft kann Bezugsperson sein', 'pädagogische Fachkraft', 'Erzieherin', 'Erzieher'],
    ],
    merkmale: [
      ['Emotionale Verankerung und Stabilität', 'emotionale Verankerung', 'Stabilität', 'Verbundenheit', 'gemeinsame Erlebnisse'],
      ['Bindung und sichtbares Bindungsverhalten unterscheiden', 'sichtbares Bindungsverhalten', 'emotionale Bindung bestehen', 'Bindung bleibt bestehen'],
    ],
  },
  'bk1-lf3-bindungsphasen': {
    vorbindung: [
      ['Nähe und Bedürfnisbefriedigung', 'Bedürfnis nach Nähe', 'enger Kontakt', 'Befriedigung von Bedürfnissen'],
      ['Ausrichtung noch nicht auf eine bestimmte Person', 'noch nicht eindeutig', 'nicht auf eine bestimmte Person', 'noch keine bestimmte Person'],
    ],
    beginn: [
      ['Zeitspanne der beginnenden Bindung', '2 und 8 Monaten', 'zwei und acht Monaten', '2 bis 8 Monate'],
      ['Vertraute und Fremde unterscheiden', 'vertraute und fremde Personen', 'reagiert unterschiedlich', 'Vertrautheit', 'beginnendes Vertrauen'],
    ],
    eindeutig: [
      ['Zeitspanne der eindeutigen Bindung', '8 Monaten und 3 Jahren', 'acht Monaten und drei Jahren', '8 Monate bis 3 Jahre'],
      ['Merkmale und gezielte Ausrichtung', 'Fremdeln', 'Trennungsangst', 'Trennungsängste', 'gezielt auf die vertraute Person'],
    ],
    reziprok: [
      ['Beginn ab etwa drei Jahren', 'ab 3 Jahren', 'ab drei Jahren'],
      ['Kind wirkt sprachlich an der Beziehung mit', 'Wünsche sprachlich', 'verhandelt', 'fragt nach', 'Wechselseitigkeit'],
    ],
  },
  'bk1-lf3-feinfuehligkeit': {
    wahrnehmung: [
      ['Signale aufmerksam bemerken', 'Signale bemerken', 'Signale wahrnehmen', 'nimmt Signale wahr'],
      ['Beispiel für ein Signal', 'Weinen', 'Lächeln', 'Körperbewegungen', 'Blickkontakt'],
    ],
    interpretation: [
      ['Bedürfnis aus Signal und Kontext erschließen', 'Bedürfnislage', 'zeitlicher Kontext', 'zeitlichen Kontext', 'Signal deuten', 'Signale richtig deuten'],
      ['Bedürfnisse oder Perspektiven unterscheiden', 'Hunger', 'Müdigkeit', 'Bedürfnis nach Nähe', 'in das Kind hineinversetzen', 'eigene Gefühle'],
    ],
    antwort: [
      ['Reaktion passt zu Bedürfnis und Entwicklungsstand', 'passt zum Bedürfnis', 'dem Bedürfnis entsprechend', 'Entwicklungsstand'],
      ['Konkrete Anpassung oder passendes Beispiel', 'Tempo und Intensität', 'bei Überforderung Beruhigung', 'bei Langeweile Anregung', 'hungriges Baby', 'müdes Baby'],
    ],
    promptheit: [
      ['Zeitnah reagieren', 'zeitnah', 'zeitnahe', 'schnell reagieren', 'ohne lange Verzögerung'],
      ['Kind kann Signal und Reaktion verbinden', 'Signal und Reaktion', 'Signal mit der Reaktion', 'Zusammenhang zwischen Signal und Reaktion', 'Hilfe zu erhalten'],
    ],
  },
  'bk1-lf3-sicherheit-exploration': {
    sensitivitaet: [
      ['Signale und Gefühle wahrnehmen', 'Signale und Gefühle', 'Gefühle wahrnehmen', 'Kindes wahrnehmen'],
      ['Angemessen antworten oder trösten', 'angemessen beantworten', 'weinendes Kind trösten', 'auf das Bedürfnis eingehen', 'zu trösten'],
    ],
    strukturierung: [
      ['Orientierung und Hilfe geben', 'Orientierung geben', 'Hilfestellung', 'beim Klettern'],
      ['Kind bleibt selbst tätig', 'ohne dem Kind alles abzunehmen', 'eigene Tätigkeit', 'Eigenaktivität', 'selbst ausprobieren'],
    ],
    intrusivitaet: [
      ['Autonomie und Eigenaktivität respektieren', 'Autonomie', 'Eigenaktivität', 'eigenes Handeln'],
      ['Zurückhaltend beobachten', 'statt ständig einzugreifen', 'nicht ständig eingreifen', 'Raum lassen', 'keine dauernde Einmischung'],
    ],
    feindseligkeit: [
      ['Respekt und Wertschätzung', 'respektvoll', 'wertschätzend', 'ruhig Grenzen setzen'],
      ['Grenzen ohne Abwertung oder Drohung', 'ohne Abwertung', 'ohne Drohung', 'nicht abwerten', 'ohne dabei abgewertet'],
    ],
  },
  'bk1-lf3-resilienz': {
    bewaltigung: [
      ['Eigene Fähigkeiten', 'eigene Fähigkeiten', 'eigene Ressourcen', 'Fähigkeiten des Kindes'],
      ['Soziale Unterstützung und Bezugspersonen', 'soziale Unterstützung', 'Bezugspersonen', 'entlastende Unterstützung'],
    ],
    faktoren: [
      ['Risiken und Schutz gemeinsam betrachten', 'Risikofaktoren', 'Schutzfaktoren', 'Belastungen und Ressourcen'],
      ['Einfluss auf Wahrscheinlichkeiten', 'Wahrscheinlichkeit', 'Wahrscheinlichkeiten', 'erschweren', 'abmildern'],
    ],
    kompensation: [
      ['Neue verlässliche nach belastenden Erfahrungen', 'verlässliche Erfahrungen', 'Erfahrung von Verlässlichkeit', 'neue sichere Beziehungen'],
      ['Teilweiser Ausgleich und veränderte Erwartungen', 'teilweise ausgleichen', 'andere Erwartungen', 'neue Erwartungen', 'teilweise kompensieren'],
    ],
    grenzen: [
      ['Frühere Erfahrungen bleiben bestehen', 'löschen frühere', 'nicht einfach aus', 'nicht ungeschehen', 'frühere Erfahrungen bleiben'],
      ['Innere Arbeitsmodelle können sich verändern', 'innere Arbeitsmodelle', 'Erwartungen an Beziehungen', 'alternative Erfahrungen'],
    ],
  },
  'bk2-lf1-bilder': {
    wechselwirkung: [
      ['Rückmeldung beeinflusst Zutrauen', 'was ich mir zutraue', 'Selbstbild beeinflussen', 'Rückmeldungen'],
      ['Auftreten beeinflusst Reaktionen anderer', 'Auftreten', 'Reaktionen anderer', 'Chancen und Unterstützung', 'Pygmalion', 'Rosenthal'],
    ],
    gespraech: [
      ['Unabhängig einschätzen und Situationen vergleichen', 'unabhängig abgeben', 'Situationen vergleichen', 'Unterschiede vergleichen'],
      ['Einordnung und Entwicklungsschritt', 'keine objektive Messung', 'konkrete Beispiele', 'Entwicklungsschritt', 'Wahrnehmungsfehler'],
    ],
  },
  'bk2-lf1-feedbackpraxis': {
    johari: [
      ['Andere nehmen etwas wahr, das man selbst übersieht', 'mir nicht auffällt', 'selbst nicht wahrnimmt', 'selbst nicht bemerkt'],
      ['Beispiel oder Einordnung im Johari-Modell', 'hektische Sprechweise', 'blinder Fleck', 'blinden Fleck', 'Reflexionshilfe'],
    ],
    situativ: [
      ['Konkrete Situation eingrenzen', 'Übergabegespräch', 'bestimmte Situation', 'konkrete Situation', 'heute im Gespräch'],
      ['Beobachtung, Wirkung und Wunsch unterscheiden', 'Beobachtung', 'Wirkung', 'Wunsch', 'Verhalten und Wirkung'],
    ],
    abschluss: [
      ['Verstandenes zusammenfassen', 'zusammenfassen', 'zusammenfasse', 'Verstandene wiedergeben'],
      ['Überprüfbaren Schritt und Rückfrage vereinbaren', 'überprüfbare Erprobung', 'Antwortzeit', 'erneut nachfragen', 'konkreten Schritt vereinbaren'],
    ],
  },
  'bk2-lf2-trennen': {
    etiketten: [
      ['Etikett oder unterstellte Absicht erkennen', 'Etikett', 'faul', 'unterstellte Absicht', 'Absicht unterstellen'],
      ['Beobachtbare Angaben festhalten', 'Zeit', 'Dauer', 'Reihenfolge', 'Kontext', 'konkretes Verhalten'],
    ],
    beschreibung: [
      ['Nachprüfbare Details zu Zeit, Ort und Verhalten', 'wann', 'wo', 'Wortlaut', 'Reihenfolge', 'Häufigkeitsangaben'],
      ['Beispiel für beobachtbares Verhalten', 'schaut zweimal zur Tür', 'legt den Stift ab', 'konkrete Bewegung'],
    ],
    hypothese: [
      ['Deutung als vorläufige Hypothese kennzeichnen', 'Hypothese', 'Hypothesen', 'mögliche Erklärungen'],
      ['Belege und Bewertungsmaßstab prüfen', 'dafür oder dagegen', 'weitere Beobachtungen', 'Maßstab', 'Gegenbeispiele'],
    ],
    protokoll: [
      ['Beobachtung zuerst dokumentieren', 'Beobachtungsprotokoll', 'Beobachtung zuerst', 'zuerst die Beobachtung'],
      ['Deutung und offene Fragen getrennt halten', 'getrennten Feld', 'getrennt', 'offene Fragen'],
    ],
  },
  'bk2-lf2-fehler': {
    verstaerkung: [
      ['Typisierung beeinflusst Erwartung', 'Typisierung', 'Erwartung', 'Erwartungen'],
      ['Unterstützung wirkt auf beobachtetes Verhalten zurück', 'verändert Unterstützung', 'angebotene Chancen', 'beeinflusst das Verhalten', 'beobachtete Verhalten'],
    ],
    unterscheiden: [
      ['Unbelegter Schluss zwischen Eigenschaften', 'logischer Fehler', 'laut also', 'unbelegt', 'dominant'],
      ['Persönlicher Maßstab oder Subjektivismus', 'Subjektivismus', 'persönlichen Bewertungsmaßstab', 'eigener Maßstab', 'Hilfsbereitschaft'],
    ],
    gegenmassnahmen: [
      ['Mehr Situationen und individuelle Beschreibungen', 'weitere Situationen', 'individuelle Beschreibungen', 'mehrfach beobachten'],
      ['Vergleichbare Chancen und Gegenbelege prüfen', 'gleiche echte Möglichkeiten', 'Gegenbeispiele', 'kollegiale Auswertung', 'unterschiedliche Sichtweisen'],
    ],
  },
  'bk2-lf3-zuhoeren': {
    paraphrase: [
      ['Inhalt in eigenen Worten wiedergeben', 'eigenen Worten', 'paraphrasieren', 'Inhalt zusammenfassen'],
      ['Gefühle vorsichtig spiegeln und korrigieren lassen', 'Gefühle spiegeln', 'vorsichtig gespiegelt', 'korrigieren', 'Sie sind besorgt'],
    ],
    fragen: [
      ['Offene Fragen zu Erleben und Anliegen', 'offene Frage', 'offene Fragen', 'Anliegen erschließen'],
      ['Fakten, Zusammenfassung und Antwortzeit', 'Fakten klären', 'Verstandene zusammenfassen', 'Antwortzeit', 'Pausen'],
    ],
    grenzen: [
      ['Verstehen und Gefühle ernst nehmen', 'möchte verstehen', 'Gefühle ernst nehmen', 'Bedürfnisse ernst nehmen', 'Wertschätzung'],
      ['Verständlich Grenzen setzen', 'ohne Beleidigungen', 'Grenze klar setzen', 'Grenze knapp', 'Abwertung'],
    ],
  },
  'bk2-lf3-vorbereiten': {
    anlass: [
      ['Beobachteter Anlass', 'Eltern berichten', 'Rückzug', 'Anlass'],
      ['Offenes Ziel für den Austausch', 'Beobachtungen abgleichen', 'Unterstützung vereinbaren', 'offenes Ziel', 'erfahren möchte'],
    ],
    beobachten: [
      ['Konkrete Situationen und Stärken auswählen', 'konkrete Situationen', 'Stärken', 'leises Sprechen', 'größeren Gruppenspielen'],
      ['Rahmenbedingungen und Perspektiven klären', 'Rahmenbedingungen', 'Zuhause und Einrichtung', 'Veränderungen'],
    ],
    rahmen: [
      ['Geschützter Ort und ausreichend Zeit', 'geschützter Ort', 'geschützten Ort', 'ausreichend Zeit', 'ungestörter Raum'],
      ['Beteiligung, Verständigung und Zuständigkeit', 'Beteiligte', 'Verständigungshilfen', 'Zuständigkeiten', 'Dolmetschhilfe'],
    ],
  },
  'bk2-lf4-spiel': {
    freiheit: [
      ['Kinder entscheiden innerhalb eines Rahmens selbst', 'entscheiden selbst', 'weitgehend selbst', 'selbst wählen', 'vereinbarten Rahmen'],
      ['Worüber Kinder entscheiden', 'Tätigkeit', 'Spielpartner', 'Partner', 'Material', 'Verlauf'],
      ['Begleitende Rolle der Fachkraft', 'schafft Bedingungen', 'Fachkraft begleitet', 'Rahmen schaffen'],
    ],
    entwicklung: [
      ['Sprache', 'Sprache', 'Sprachentwicklung', 'sprachliche Entwicklung', 'Sprachkompetenz'],
      ['Motorik', 'Motorik', 'motorische Entwicklung', 'motorische Fähigkeiten'],
      ['Denken und Problemlösen', 'Problemlösen', 'Probleme lösen', 'kognitive Entwicklung'],
      ['Soziales Aushandeln', 'Aushandlung', 'Regeln aushandeln', 'Konflikte lösen', 'soziale Entwicklung', 'soziale Kompetenzen', 'Kooperation'],
      ['Umgang mit Gefühlen', 'Umgang mit Gefühlen', 'emotionale Entwicklung', 'Gefühle regulieren', 'Emotionen regulieren'],
    ],
    merkmale: [
      ['Zweckfreiheit', 'Zweckfreiheit', 'zweckfrei', 'kein äußeres Ziel'],
      ['Aktives Tun', 'aktives Tun', 'konkretes Tun'],
      ['Anspannung und Entspannung', 'Anspannung und Entspannung', 'Spannung und Entspannung'],
      ['Gegenwärtigkeit', 'Gegenwärtigkeit', 'im Hier und Jetzt'],
      ['Geschlossene Spielwelt', 'geschlossene Spielwelt', 'in sich geschlossene Welt', 'eigene Spielwelt'],
      ['Als-ob-Realität', 'Als-ob', 'Als-ob-Realität', 'so tun als ob'],
    ],
  },
  'bk2-lf4-freispiel': {
    bedeutung: [
      ['Entscheidungen und Selbstständigkeit', 'eigene Entscheidungen', 'eigene Ideen', 'Selbstständigkeit', 'Selbstwirksamkeit'],
      ['Gemeinsames Lernen und Aushandeln', 'Kompromisse', 'Konfliktbearbeitung', 'voneinander lernen', 'Umgang mit Gefühlen'],
    ],
    zeit: [
      ['Lange und ununterbrochene Spielphasen', 'ununterbrochene Phasen', 'ununterbrochene Spielzeit', 'nicht ständig unterbrechen', 'ausreichend lange'],
      ['Zeit für Planung und Vertiefung', 'Rollenabsprachen', 'Wiederaufnehmen', 'vertieftes Spiel', 'Zeit für Planung'],
    ],
    raum: [
      ['Spielbereiche, Rückzug und Bewegung', 'Spielbereiche', 'Rückzug', 'Bewegung'],
      ['Zugängliche und offen nutzbare Materialien', 'Material zugänglich', 'offene Materialien', 'mehrere Verwendungen', 'Vorhaben stehen lassen'],
    ],
    begleitung: [
      ['Erreichbare Fachkraft hilft situativ', 'erreichbare Fachkraft', 'unterstützt den Einstieg', 'bei Bedarf kurz mit', 'zieht sich wieder zurück'],
      ['Schutz, Regeln und Rechte bleiben verbindlich', 'Rechte anderer', 'vereinbarte Regeln', 'Schutz', 'andere zu gefährden'],
    ],
  },
  'bk2-lf4-wettbewerb': {
    unterschied: [
      ['Zufall und Können unterscheiden', 'Würfelspiel', 'Zufall', 'Geschicklichkeit', 'Geschicklichkeitsaufgabe'],
      ['Ergebnis gemeinsam einordnen', 'Übung', 'Ursachen des Ergebnisses', 'allgemeiner Unfähigkeit', 'nicht automatisch unfähig'],
    ],
    verlieren: [
      ['Enttäuschung erlaubt keine pauschale Diagnose', 'keine sichere Diagnose', 'keine Diagnose', 'Persönlichkeitszuschreibung', 'Selbstwert'],
      ['Situation und Erfahrungen beobachten', 'bisherige Erfahrungen', 'Anforderungen und Begleitung', 'Situation beobachten'],
    ],
    gestaltung: [
      ['Klare Regeln, Chancen und Anforderungen', 'verständliche Regeln', 'Beteiligungschancen', 'überschaubare Anforderungen'],
      ['Kooperation und echte Beiträge', 'kooperative Varianten', 'gemeinsame Lösung', 'echten Beitrag', 'gemeinsam lösen'],
    ],
  },
  'bk2-lf4-raeume': {
    zugang: [
      ['Klare Bereiche und feste Materialplätze', 'feste Materialplätze', 'erkennbare Bereiche', 'Übersicht', 'feste Plätze'],
      ['Selbstständiger Materialzugang', 'selbstständig erreichbar', 'Material selbst erreichen', 'leicht zugänglich'],
    ],
    beduerfnisse: [
      ['Barrieren und unterschiedliche Fähigkeiten', 'Hindernisse verringern', 'unterschiedliche Fähigkeiten', 'Barrieren abbauen'],
      ['Rückzug und Bewegung', 'Rückzug', 'Rückzugsorte', 'Bewegung', 'Bewegungsraum'],
    ],
    mitbestimmung: [
      ['Kinder zeigen, erproben und geben Rückmeldung', 'Lieblingsorte', 'Veränderungen erproben', 'Erfahrungen rückmelden', 'mitbestimmen'],
      ['Beteiligung über Abstimmung hinaus', 'sichtbare Pläne', 'Bilder', 'tatsächlicher Nutzung', 'weniger lautsprachliche Kinder', 'Abstimmung genügt nicht'],
    ],
  },
  'mathematik-regression-korrelation': {
    richtung: [
      ['Positiver Zusammenhang', 'gleichsinnig', 'desto mehr', 'y wird größer', 'positives Vorzeichen'],
      ['Negativer Zusammenhang', 'gegensinnig', 'desto weniger', 'y wird kleiner', 'negatives Vorzeichen', 'fallende Gerade'],
    ],
    rechnung: [
      ['Quotient', 'Quotient', 'Steigungen teilen'],
      ['Wurzel', 'Wurzel', 'Wurzel ziehen'],
      ['Vorzeichen nach Richtung', 'passende Vorzeichen', 'negative Richtung', 'negatives Vorzeichen'],
    ],
    staerke: [
      ['Betrag für Stärke', 'Betrag', 'Absolutwert', 'ohne Vorzeichen'],
      ['Stärke von Richtung unterscheiden', 'hohen gegensinnigen Zusammenhang', 'starker negativer Zusammenhang', 'Stärke und Richtung'],
    ],
  },
};
