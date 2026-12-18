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

Es gibt keine feste Tabelle mehr. Der Ablageort wird zur Laufzeit bestimmt
(`src/utils/toolLookup.js` → `docTypeFor`):

1. Hat das Tool-Dokument in DocPouch ein Feld `docType: { type, subType }`, gilt dieses.
2. Sonst: `type` aus der Ebene (`normative` = 1, `strategic` = 2, `operative` = 3),
   `subType` = Tool-`id`.

Neue Tools brauchen dafür keinen Code – nur einen Eintrag (DocPouch oder
`src/data/management-tools.json`) und eine gleichnamige Datenstruktur.
