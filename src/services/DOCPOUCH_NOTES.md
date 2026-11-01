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

## DOC_TYPES (type/subType pro Tool)

| Tool                | type | subType |
| ------------------- | ---- | ------- |
| VisionMissionValues | 1    | 1       |
| SWOT                | 2    | 1       |
| PESTEL              | 3    | 1       |
| TOWS                | 4    | 1       |
| Scoring             | 5    | 1       |
| DistanceCore        | 6    | 1       |
| SysConsens          | 7    | 1       |

```

Was möchtest du als nächstes angehen?
```
