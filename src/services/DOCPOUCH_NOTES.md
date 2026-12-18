Stand: 20260316

````markdown
# DocPouch – Wichtige Erkenntnisse

## Server starten

```bash
cd C:\Users\Deane\doc-pouch
npm run run
# Läuft auf http://localhost:3030
```
````

## API – Wichtige Felder

### Dokument erstellen (`createDocument`)

- `subType` – grosses T! (nicht `subtype`)
- `content` – muss ein **Object oder Array** sein, KEIN JSON-String!
- Beispiel:

```javascript
client.createDocument({
  type: 1,
  subType: 1,
  title: "Mein Dokument",
  content: { key: "value" }, // ← Object, nicht JSON.stringify()!
  shareWithGroup: false,
  shareWithDepartment: false,
});
```

### Dokument laden (`fetchDocuments`)

- Gibt Objekte zurück – kein `JSON.parse()` nötig!

### Data Structure erstellen (`createStructure`)

- Feld heisst `name` – nicht `title`!

## Client-Methoden (echte Namen!)

| Dokumentation              | Tatsächlicher Name |
| -------------------------- | ------------------ |
| listDataStructures         | getStructures      |
| createDataStructure        | createStructure    |
| listDocumentTypes          | getTypes           |
| createOrUpdateDocumentType | createType         |
| deleteDocument             | removeDocument     |

## Ablageort (type/subType) pro Tool

Das Dashboard rechnet **keine eigenen Nummern** aus. Wo die Dokumente eines
Tools liegen, steht nur in der Tool-Definition (DocPouch 0/0):

```json
"assignments": {
  "<rolle>": { "structureId": "...", "type": 3, "subType": 0 }
}
```

Die Zuordnungen entstehen im Tool Manager (Manifest laden → Rollen-Review →
speichern). Die Richtung einer Rolle (`provides`/`consumes`/`both`) kommt aus
dem gespeicherten Manifest; Formulare schreiben nur in `provides`/`both`.

Hat ein Tool keine Zuordnung, zeigt seine Seite einen Hinweis statt zu raten.

Reserviert für das Dashboard selbst (werden von `setupDocPouch()` angelegt):
`0/0` Tool Definition · `0/1` Data Import Template · `0/2` Data Import String ·
`0/3` Documents Flow Recommendation.
